// Package host connects the service to the shared HTTP deployment.
package host

import (
	"github.com/shopspring/decimal"

	"github.com/sloweyyy/GreenLedger/services/certifier/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/certifier/internal/models"
	"github.com/sloweyyy/GreenLedger/services/certifier/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/certifier/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/database"
	"github.com/sloweyyy/GreenLedger/shared/logger"
)

func Migrate(db *database.PostgresDB, l *logger.Logger) error {
	// Project and certificate associations form a cycle in GORM.
	db.DisableForeignKeyConstraintWhenMigrating = true
	defer func() { db.DisableForeignKeyConstraintWhenMigrating = false }()
	if err := db.Migrate(
		&models.Certificate{},
		&models.CertificateVerification{},
		&models.CertificateTransfer{},
		&models.CertificateTemplate{},
		&models.CertificateProject{},
	); err != nil {
		return err
	}
	project := models.CertificateProject{Name: Project, Type: "internal", Location: "GreenLedger", Standard: "Internal activity points only", TotalCredits: decimal.NewFromInt(1000000000), AvailableCredits: decimal.NewFromInt(1000000000), IsActive: true}
	return db.Where("name = ?", Project).FirstOrCreate(&project).Error
}

const Project = "GreenLedger activity rewards"

func New(db *database.PostgresDB, l *logger.Logger) *handler.CertificateHandler {
	return handler.NewCertificateHandler(service.NewCertificateService(repository.NewCertificateRepository(db, l), repository.NewProjectRepository(db, l), l), l)
}
