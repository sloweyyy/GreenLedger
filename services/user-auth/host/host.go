// Package host connects the service to the shared HTTP deployment.
package host

import (
	"context"

	"github.com/sloweyyy/GreenLedger/services/user-auth/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/user-auth/internal/models"
	"github.com/sloweyyy/GreenLedger/services/user-auth/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/user-auth/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/database"
	"github.com/sloweyyy/GreenLedger/shared/logger"
)

func Migrate(db *database.PostgresDB, l *logger.Logger) error {
	if err := db.Migrate(
		&models.User{},
		&models.Role{},
		&models.Permission{},
		&models.Session{},
		&models.UserProfile{},
		&models.PasswordResetToken{},
		&models.EmailVerificationToken{},
	); err != nil {
		return err
	}
	return InitializeRolesAndPermissions(context.Background(), repository.NewRoleRepository(db, l), repository.NewPermissionRepository(db, l), l)
}
func New(db *database.PostgresDB, l *logger.Logger, secret string) *handler.AuthHandler {
	users := repository.NewUserRepository(db, l)
	auth := service.NewAuthService(users, repository.NewSessionRepository(db, l), repository.NewRoleRepository(db, l), secret, l)
	return handler.NewAuthHandler(auth, service.NewUserService(users, l), l)
}
