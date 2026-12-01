package models

import "time"

type UserRole string

const (
	RoleAdmin UserRole = "admin"
	RoleUser  UserRole = "user"
)

type User struct {
	ID           string    `json:"id" db:"id"`
	Name         string    `json:"name" db:"name"`
	Username     string    `json:"username" db:"username"`
	Email        string    `json:"email" db:"email"`
	PasswordHash string    `json:"-" db:"password_hash"`
	Role         UserRole  `json:"role" db:"role"`
	Phone        string    `json:"phone,omitempty" db:"phone"`
	AvatarURL    string    `json:"avatar,omitempty" db:"avatar_url"`
	AddressLine  string    `json:"address_line,omitempty" db:"address_line"`
	City         string    `json:"city,omitempty" db:"city"`
	PostalCode   string    `json:"postal_code,omitempty" db:"postal_code"`
	Province     string    `json:"province,omitempty" db:"province"`
	CreatedAt    time.Time `json:"created_at" db:"created_at"`
}

type Product struct {
	ID              string    `json:"id" db:"id"`
	Title           string    `json:"title" db:"title"`
	Slug            string    `json:"slug" db:"slug"`
	CategoryID      string    `json:"category" db:"category_id"`
	CategoryName    string    `json:"category_name,omitempty" db:"category_name"`
	Price           float64   `json:"price" db:"price"`
	OriginalPrice   float64   `json:"original_price,omitempty" db:"original_price"`
	DiscountPercent int       `json:"discount_percent" db:"discount_percent"`
	Stock           int       `json:"stock" db:"stock"`
	CoverImage      string    `json:"cover_image" db:"cover_image"`
	Author          string    `json:"author" db:"author"`
	Publisher       string    `json:"publisher" db:"publisher"`
	PublicationYear int       `json:"publication_year" db:"publication_year"`
	ISBN            string    `json:"isbn" db:"isbn"`
	Pages           int       `json:"pages" db:"pages"`
	Language        string    `json:"language" db:"language"`
	Description     string    `json:"description" db:"description"`
	Rating          float64   `json:"rating" db:"rating"`
	ReviewCount     int       `json:"review_count" db:"review_count"`
	IsBestseller    bool      `json:"is_bestseller" db:"is_bestseller"`
	IsNew           bool      `json:"is_new" db:"is_new"`
	IsPromo         bool      `json:"is_promo" db:"is_promo"`
	Featured        bool      `json:"featured" db:"featured"`
	CreatedAt       time.Time `json:"created_at" db:"created_at"`
}

type OrderItem struct {
	ID           string  `json:"id" db:"id"`
	OrderID      string  `json:"order_id" db:"order_id"`
	ProductID    string  `json:"product_id" db:"product_id"`
	ProductTitle string  `json:"product_title" db:"product_title"`
	CoverImage   string  `json:"cover_image" db:"cover_image"`
	Price        float64 `json:"price" db:"price"`
	Quantity     int     `json:"quantity" db:"quantity"`
	Subtotal     float64 `json:"subtotal" db:"subtotal"`
}

type Order struct {
	ID                 string      `json:"id" db:"id"`
	OrderNumber        string      `json:"order_number" db:"order_number"`
	UserID             string      `json:"user_id" db:"user_id"`
	UserName           string      `json:"user_name" db:"user_name"`
	UserEmail          string      `json:"user_email" db:"user_email"`
	Items              []OrderItem `json:"items,omitempty"`
	TotalAmount        float64     `json:"total_amount" db:"total_amount"`
	DiscountAmount     float64     `json:"discount_amount" db:"discount_amount"`
	ShippingFee        float64     `json:"shipping_fee" db:"shipping_fee"`
	FinalAmount        float64     `json:"final_amount" db:"final_amount"`
	Status             string      `json:"status" db:"status"` // pending, processing, shipped, delivered, cancelled
	ShippingFullName   string      `json:"shipping_full_name" db:"shipping_full_name"`
	ShippingPhone      string      `json:"shipping_phone" db:"shipping_phone"`
	ShippingAddress    string      `json:"shipping_address" db:"shipping_address"`
	ShippingCity       string      `json:"shipping_city" db:"shipping_city"`
	ShippingPostalCode string      `json:"shipping_postal_code" db:"shipping_postal_code"`
	Courier            string      `json:"courier" db:"courier"`
	CourierService     string      `json:"courier_service" db:"courier_service"`
	PaymentMethod      string      `json:"payment_method" db:"payment_method"`
	PaymentStatus      string      `json:"payment_status" db:"payment_status"`
	TrackingNumber     string      `json:"tracking_number,omitempty" db:"tracking_number"`
	Notes              string      `json:"notes,omitempty" db:"notes"`
	CreatedAt          time.Time   `json:"created_at" db:"created_at"`
}

type Review struct {
	ID         string    `json:"id" db:"id"`
	ProductID  string    `json:"product_id" db:"product_id"`
	UserID     string    `json:"user_id" db:"user_id"`
	UserName   string    `json:"user_name" db:"user_name"`
	UserAvatar string    `json:"user_avatar,omitempty" db:"user_avatar"`
	Rating     int       `json:"rating" db:"rating"`
	Comment    string    `json:"comment" db:"comment"`
	Status     string    `json:"status" db:"status"`
	CreatedAt  time.Time `json:"created_at" db:"created_at"`
}

type LoginRequest struct {
	Identifier string `json:"identifier" binding:"required"`
	Password   string `json:"password" binding:"required"`
}

type RegisterRequest struct {
	Name     string `json:"name" binding:"required"`
	Username string `json:"username" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
	Phone    string `json:"phone"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}
