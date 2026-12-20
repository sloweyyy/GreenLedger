package host

import (
	"context"
	"fmt"
	"time"

	"github.com/sloweyyy/GreenLedger/services/calculator/internal/models"
	"github.com/sloweyyy/GreenLedger/services/calculator/internal/repository"
	sharedLogger "github.com/sloweyyy/GreenLedger/shared/logger"
)

func InitializeEmissionFactors(ctx context.Context, repo *repository.EmissionFactorRepository, logger *sharedLogger.Logger) error {
	// Check if emission factors already exist
	factors, _, err := repo.GetAll(ctx, "", "", 1, 0)
	if err != nil {
		return fmt.Errorf("failed to check existing emission factors: %w", err)
	}

	if len(factors) > 0 {
		logger.LogInfo(ctx, "emission factors already initialized")
		return nil
	}

	logger.LogInfo(ctx, "initializing default emission factors")

	defaultFactors := []*models.EmissionFactor{
		// Vehicle travel factors (kg CO2 per km)
		{ActivityType: models.ActivityTypeVehicleTravel, SubType: models.VehicleTypeCarGasoline, FactorCO2: 0.21, Unit: "km", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeVehicleTravel, SubType: models.VehicleTypeCarDiesel, FactorCO2: 0.17, Unit: "km", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeVehicleTravel, SubType: models.VehicleTypeCarElectric, FactorCO2: 0.05, Unit: "km", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeVehicleTravel, SubType: models.VehicleTypeCarHybrid, FactorCO2: 0.12, Unit: "km", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeVehicleTravel, SubType: models.VehicleTypeMotorcycle, FactorCO2: 0.14, Unit: "km", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeVehicleTravel, SubType: models.VehicleTypeBus, FactorCO2: 0.08, Unit: "km", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeVehicleTravel, SubType: models.VehicleTypeTrain, FactorCO2: 0.04, Unit: "km", Source: "EPA 2023", Location: ""},

		// Electricity factors (kg CO2 per kWh) - varies by location
		{ActivityType: models.ActivityTypeElectricity, SubType: "grid", FactorCO2: 0.5, Unit: "kWh", Source: "IEA 2023", Location: "US"},
		{ActivityType: models.ActivityTypeElectricity, SubType: "grid", FactorCO2: 0.3, Unit: "kWh", Source: "IEA 2023", Location: "EU"},
		{ActivityType: models.ActivityTypeElectricity, SubType: "grid", FactorCO2: 0.7, Unit: "kWh", Source: "IEA 2023", Location: "CN"},
		{ActivityType: models.ActivityTypeElectricity, SubType: "grid", FactorCO2: 0.45, Unit: "kWh", Source: "IEA 2023", Location: ""}, // Global average

		// Purchase factors (kg CO2 per USD)
		{ActivityType: models.ActivityTypePurchase, SubType: models.PurchaseCategoryFood, FactorCO2: 0.5, Unit: "USD", Source: "DEFRA 2023", Location: ""},
		{ActivityType: models.ActivityTypePurchase, SubType: models.PurchaseCategoryClothing, FactorCO2: 0.8, Unit: "USD", Source: "DEFRA 2023", Location: ""},
		{ActivityType: models.ActivityTypePurchase, SubType: models.PurchaseCategoryElectronics, FactorCO2: 0.3, Unit: "USD", Source: "DEFRA 2023", Location: ""},
		{ActivityType: models.ActivityTypePurchase, SubType: models.PurchaseCategoryFurniture, FactorCO2: 0.4, Unit: "USD", Source: "DEFRA 2023", Location: ""},
		{ActivityType: models.ActivityTypePurchase, SubType: models.PurchaseCategoryOther, FactorCO2: 0.35, Unit: "USD", Source: "DEFRA 2023", Location: ""},

		// Flight factors (kg CO2 per km per passenger)
		{ActivityType: models.ActivityTypeFlight, SubType: models.FlightClassEconomy, FactorCO2: 0.15, Unit: "km", Source: "ICAO 2023", Location: ""},
		{ActivityType: models.ActivityTypeFlight, SubType: models.FlightClassBusiness, FactorCO2: 0.25, Unit: "km", Source: "ICAO 2023", Location: ""},
		{ActivityType: models.ActivityTypeFlight, SubType: models.FlightClassFirst, FactorCO2: 0.35, Unit: "km", Source: "ICAO 2023", Location: ""},

		// Heating factors (kg CO2 per unit)
		{ActivityType: models.ActivityTypeHeating, SubType: models.HeatingFuelNaturalGas, FactorCO2: 2.0, Unit: "m3", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeHeating, SubType: models.HeatingFuelOil, FactorCO2: 2.7, Unit: "L", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeHeating, SubType: models.HeatingFuelElectric, FactorCO2: 0.5, Unit: "kWh", Source: "EPA 2023", Location: ""},
		{ActivityType: models.ActivityTypeHeating, SubType: models.HeatingFuelPropane, FactorCO2: 1.5, Unit: "L", Source: "EPA 2023", Location: ""},
	}

	// Set timestamps
	now := time.Now().UTC()
	for _, factor := range defaultFactors {
		factor.LastUpdated = now
	}

	if err := repo.BulkCreate(ctx, defaultFactors); err != nil {
		return fmt.Errorf("failed to create default emission factors: %w", err)
	}

	logger.LogInfo(ctx, "default emission factors initialized successfully",
		sharedLogger.Int("count", len(defaultFactors)))

	return nil
}
