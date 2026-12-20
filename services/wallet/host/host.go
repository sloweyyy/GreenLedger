// Package host connects the service to the shared HTTP deployment.
package host

import (
	"context"

	"github.com/shopspring/decimal"

	"github.com/sloweyyy/GreenLedger/services/wallet/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/wallet/internal/models"
	"github.com/sloweyyy/GreenLedger/services/wallet/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/wallet/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/database"
	"github.com/sloweyyy/GreenLedger/shared/logger"
)

func Migrate(db *database.PostgresDB, l *logger.Logger) error {
	// Batch reference IDs also refer to tracker activities. Avoid circular inferred FKs.
	db.DisableForeignKeyConstraintWhenMigrating = true
	defer func() { db.DisableForeignKeyConstraintWhenMigrating = false }()
	if err := db.Migrate(
		&models.Wallet{},
		&models.Transaction{},
		&models.TransactionBatch{},
		&models.CreditReservation{},
		&models.WalletSnapshot{},
	); err != nil {
		return err
	}
	return nil
}

// Balance notifications have no subscribers in the single-process deployment.
type direct struct{}

func (direct) PublishBalanceUpdated(context.Context, *service.BalanceUpdatedEvent) error { return nil }
func (direct) PublishTransferCompleted(context.Context, *service.TransferCompletedEvent) error {
	return nil
}

type Wallet struct {
	*handler.WalletHandler
	s *service.WalletService
}

func New(db *database.PostgresDB, l *logger.Logger) *Wallet {
	w := service.NewWalletService(repository.NewWalletRepository(db, l), repository.NewTransactionRepository(db, l), direct{}, l)
	return &Wallet{handler.NewWalletHandler(w, l), w}
}
func (w *Wallet) Award(ctx context.Context, user, id, name string, qty float64) error {
	_, err := w.s.CreditBalance(ctx, &service.CreditBalanceRequest{UserID: user, Amount: decimal.NewFromFloat(qty).Round(4), Source: "activity", Description: name, ReferenceID: id})
	return err
}
func (w *Wallet) Spend(ctx context.Context, user string, qty decimal.Decimal) error {
	_, err := w.s.DebitBalance(ctx, &service.DebitBalanceRequest{UserID: user, Amount: qty, Description: "Internal activity certificate"})
	return err
}
