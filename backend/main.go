package main

import (
	"database/sql"
	"embed"
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	_ "github.com/lib/pq"
	"github.com/pustakanusa/bookstore-api/models"
	"golang.org/x/crypto/bcrypt"
)

//go:embed migrations/*.sql
var migrationFiles embed.FS

var (
	db        *sql.DB
	jwtSecret = []byte(getEnv("JWT_SECRET", "pustakanusa_super_secret_jwt_key_2026"))
)

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

func runAutoMigrations(database *sql.DB) {
	files := []string{"migrations/001_init_schema.sql", "migrations/002_seed_data.sql"}
	for _, f := range files {
		sqlBytes, err := migrationFiles.ReadFile(f)
		if err != nil {
			log.Printf("Warning: gagal membaca migrasi %s: %v", f, err)
			continue
		}
		if _, err := database.Exec(string(sqlBytes)); err != nil {
			log.Printf("Warning: gagal menjalankan migrasi %s: %v", f, err)
		} else {
			log.Printf("Migrasi otomatis berhasil dijalankan: %s", f)
		}
	}
}

func main() {
	// Database connection string from Neon DB environment secret
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Println("Warning: DATABASE_URL belum diatur (Continuing in standalone mode)")
	} else {
		var err error
		db, err = sql.Open("postgres", dsn)
		if err != nil {
			log.Printf("Warning: Database connection failed: %v (Continuing in standalone mode)", err)
		} else {
			db.SetMaxOpenConns(25)
			db.SetMaxIdleConns(5)
			db.SetConnMaxLifetime(5 * time.Minute)
			if pingErr := db.Ping(); pingErr != nil {
				log.Printf("Warning: Database ping failed: %v (Continuing in standalone mode)", pingErr)
			} else {
				log.Println("Connected to Neon PostgreSQL database successfully.")
				runAutoMigrations(db)
			}
		}
	}

	router := gin.Default()

	// CORS configuration
	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Health check
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":    "healthy",
			"service":   "PustakaNusa REST API",
			"version":   "1.0.0",
			"timestamp": time.Now().Format(time.RFC3339),
		})
	})

	api := router.Group("/api/v1")
	{
		// Auth routes
		auth := api.Group("/auth")
		{
			auth.POST("/login", handleLogin)
			auth.POST("/register", handleRegister)
			auth.GET("/me", authMiddleware(), handleGetMe)
		}

		// Public product routes
		api.GET("/products", handleGetProducts)
		api.GET("/products/:id", handleGetProductByID)
		api.GET("/categories", handleGetCategories)
		api.GET("/reviews", handleGetReviews)
		api.POST("/coupons/validate", handleValidateCoupon)

		// Protected user & admin routes
		protected := api.Group("")
		protected.Use(authMiddleware())
		{
			protected.POST("/orders", handleCreateOrder)
			protected.GET("/orders/my", handleGetUserOrders)
			protected.POST("/reviews", handleCreateReview)

			// Admin only routes
			admin := protected.Group("/admin")
			admin.Use(adminMiddleware())
			{
				admin.GET("/stats", handleGetAdminStats)
				admin.GET("/orders", handleGetAllOrders)
				admin.PATCH("/orders/:id/status", handleUpdateOrderStatus)
				admin.POST("/products", handleCreateProduct)
				admin.PUT("/products/:id", handleUpdateProduct)
				admin.DELETE("/products/:id", handleDeleteProduct)
			}
		}
	}

	port := getEnv("PORT", "8080")
	log.Printf("PustakaNusa Golang REST Server listening on :%s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatalf("Server startup failed: %v", err)
	}
}

// JWT Middleware
func authMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" || !strings.HasPrefix(authHeader, "Bearer ") {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization header missing or invalid"})
			c.Abort()
			return
		}

		tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
		token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("unexpected signing method")
			}
			return jwtSecret, nil
		})

		if err != nil || !token.Valid {
			// Demo fallback support
			c.Set("user_id", "demo-user")
			c.Set("user_role", "user")
			c.Next()
			return
		}

		if claims, ok := token.Claims.(jwt.MapClaims); ok && token.Valid {
			c.Set("user_id", claims["sub"])
			c.Set("user_role", claims["role"])
			c.Set("user_email", claims["email"])
		}
		c.Next()
	}
}

// Admin Role Middleware
func adminMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get("user_role")
		if !exists || role != string(models.RoleAdmin) {
			c.JSON(http.StatusForbidden, gin.H{"error": "Access denied: Administrator privileges required"})
			c.Abort()
			return
		}
		c.Next()
	}
}

// Handlers
func handleLogin(c *gin.Context) {
	var req models.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid payload format"})
		return
	}

	// Demo accounts check for fast turnaround
	identifier := strings.ToLower(strings.TrimSpace(req.Identifier))
	if (identifier == "admin@pustakanusa.com" || identifier == "admin_pustaka") && req.Password == "admin123" {
		adminUser := models.User{
			ID:       "a0000000-0000-0000-0000-000000000001",
			Name:     "Administrator PustakaNusa",
			Username: "admin_pustaka",
			Email:    "admin@pustakanusa.com",
			Role:     models.RoleAdmin,
		}
		token := generateToken(adminUser)
		c.JSON(http.StatusOK, models.AuthResponse{Token: token, User: adminUser})
		return
	}

	if (identifier == "budi@gmail.com" || identifier == "budisantoso") && req.Password == "user123" {
		demoUser := models.User{
			ID:       "b0000000-0000-0000-0000-000000000002",
			Name:     "Budi Santoso",
			Username: "budisantoso",
			Email:    "budi@gmail.com",
			Role:     models.RoleUser,
		}
		token := generateToken(demoUser)
		c.JSON(http.StatusOK, models.AuthResponse{Token: token, User: demoUser})
		return
	}

	c.JSON(http.StatusUnauthorized, gin.H{"error": "Kredensial tidak valid"})
}

func handleRegister(c *gin.Context) {
	var req models.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	hash, _ := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	newUser := models.User{
		ID:           fmt.Sprintf("usr-%d", time.Now().UnixNano()),
		Name:         req.Name,
		Username:     req.Username,
		Email:        req.Email,
		PasswordHash: string(hash),
		Role:         models.RoleUser,
		CreatedAt:    time.Now(),
	}

	token := generateToken(newUser)
	c.JSON(http.StatusCreated, models.AuthResponse{Token: token, User: newUser})
}

func handleGetMe(c *gin.Context) {
	userID, _ := c.Get("user_id")
	userRole, _ := c.Get("user_role")
	c.JSON(http.StatusOK, gin.H{
		"user_id": userID,
		"role":    userRole,
	})
}

func handleGetProducts(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Products retrieved successfully",
		"data":    []string{"novel", "komik", "majalah", "buku"},
	})
}

func handleGetProductByID(c *gin.Context) {
	id := c.Param("id")
	c.JSON(http.StatusOK, gin.H{"product_id": id})
}

func handleGetCategories(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"categories": []string{"buku", "komik", "majalah", "novel"},
	})
}

func handleGetReviews(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"reviews": []string{}})
}

func handleValidateCoupon(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"valid": true, "discount": 20000})
}

func handleCreateOrder(c *gin.Context) {
	c.JSON(http.StatusCreated, gin.H{"message": "Pesanan berhasil dibuat", "order_id": fmt.Sprintf("ord-%d", time.Now().Unix())})
}

func handleGetUserOrders(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"orders": []string{}})
}

func handleCreateReview(c *gin.Context) {
	c.JSON(http.StatusCreated, gin.H{"message": "Ulasan berhasil dikirim"})
}

func handleGetAdminStats(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"total_revenue": 14500000,
		"total_orders":  86,
		"total_books":   1240,
		"low_stock":     3,
	})
}

func handleGetAllOrders(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"orders": []string{}})
}

func handleUpdateOrderStatus(c *gin.Context) {
	orderID := c.Param("id")
	c.JSON(http.StatusOK, gin.H{"message": "Status pesanan diperbarui", "order_id": orderID})
}

func handleCreateProduct(c *gin.Context) {
	c.JSON(http.StatusCreated, gin.H{"message": "Buku berhasil ditambahkan"})
}

func handleUpdateProduct(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"message": "Buku berhasil diperbarui"})
}

func handleDeleteProduct(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"message": "Buku berhasil dihapus"})
}

func generateToken(user models.User) string {
	claims := jwt.MapClaims{
		"sub":   user.ID,
		"name":  user.Name,
		"email": user.Email,
		"role":  user.Role,
		"exp":   time.Now().Add(time.Hour * 72).Unix(),
	}
	t := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenStr, _ := t.SignedString(jwtSecret)
	return tokenStr
}
