import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

import {
  vehiclesApi,
  driversApi,
  rentalsApi,
  inspectionsApi,
  auditApi
} from '../api';

const FleetContext = createContext(null);

export function FleetProvider({ children }) {
  const [rentals, setRentals] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [accidents, setAccidents] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Initial data load via API layer
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setIsLoading(true);
        const [vList, dList, rList, insList, accList] = await Promise.all([
          vehiclesApi.getVehicles().catch(() => null),
          driversApi.getDrivers().catch(() => null),
          rentalsApi.getRentals().catch(() => null),
          inspectionsApi.getInspections().catch(() => []),
          inspectionsApi.getAccidents().catch(() => [])
        ]);

        if (isMounted) {
          if (Array.isArray(vList)) setVehicles(vList);
          if (Array.isArray(dList)) setDrivers(dList);
          if (Array.isArray(rList)) setRentals(rList);
          if (Array.isArray(insList)) setInspections(insList);
          if (Array.isArray(accList)) setAccidents(accList);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load fleet data via API layer:', err);
          setError(err.message || 'Failed to load fleet records');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Helper: Update vehicle status (e.g. 'Available', 'Rented', 'Maintenance') and optionally assign/unassign driver & update mileage
  const updateVehicleStatus = useCallback((vehicleIdOrPlate, newStatus, driverName = null, newMileage = null) => {
    const rawNum = !isNaN(Number(vehicleIdOrPlate))
      ? Number(vehicleIdOrPlate)
      : String(vehicleIdOrPlate).toUpperCase().startsWith('VEH-')
      ? parseInt(String(vehicleIdOrPlate).toUpperCase().replace('VEH-', ''), 10)
      : null;

    setVehicles((prev) =>
      prev.map((v) => {
        const vRawNum = !isNaN(Number(v.id))
          ? Number(v.id)
          : String(v.id).toUpperCase().startsWith('VEH-')
          ? parseInt(String(v.id).toUpperCase().replace('VEH-', ''), 10)
          : v.dbId || null;

        const idMatches =
          v.id === vehicleIdOrPlate ||
          String(v.id) === String(vehicleIdOrPlate) ||
          (rawNum !== null && vRawNum !== null && rawNum === vRawNum);

        if (
          idMatches ||
          v.plate === vehicleIdOrPlate ||
          v.name === vehicleIdOrPlate
        ) {
          const updated = {
            ...v,
            status: newStatus,
            ...(driverName !== null ? { driver: driverName } : {}),
            ...(newMileage !== null && !isNaN(Number(newMileage)) ? { mileage: `${Number(newMileage).toLocaleString()} mi` } : {})
          };
          // Asynchronously sync to API layer
          vehiclesApi.updateVehicle(v.id, updated).catch(console.error);
          return updated;
        }
        return v;
      })
    );

    auditApi.appendAuditLog({
      action: 'Vehicle Status Changed',
      module: 'Vehicles',
      details: `Vehicle "${vehicleIdOrPlate}" updated to "${newStatus}"${driverName ? ` (Driver: ${driverName})` : ''}`
    });
  }, []);

  // Helper: Update driver vehicle assignment
  const updateDriverVehicle = useCallback((driverIdOrName, vehicleName = null) => {
    setDrivers((prev) =>
      prev.map((d) => {
        if (d.id === driverIdOrName || d.name === driverIdOrName) {
          const updated = {
            ...d,
            ...(vehicleName !== null ? { vehicle: vehicleName } : {})
          };
          driversApi.updateDriver(d.id, updated).catch(console.error);
          return updated;
        }
        return d;
      })
    );
  }, []);

  const refreshVehicles = useCallback(async () => {
    try {
      const vList = await vehiclesApi.getVehicles();
      if (Array.isArray(vList)) setVehicles(vList);
    } catch (err) {
      console.error('Failed to refresh vehicles:', err);
    }
  }, []);

  const refreshDrivers = useCallback(async () => {
    try {
      const dList = await driversApi.getDrivers();
      if (Array.isArray(dList)) setDrivers(dList);
    } catch (err) {
      console.error('Failed to refresh drivers:', err);
    }
  }, []);

  // Helper: Add or update rental
  const saveRental = useCallback(async (rentalData) => {
    const exists = rentals.some((r) => r.id === rentalData.id);
    let saved = rentalData;
    try {
      saved = exists
        ? await rentalsApi.updateRental(rentalData.id, rentalData)
        : await rentalsApi.createRental(rentalData);
    } catch (err) {
      console.error('Failed to persist rental:', err);
    }

    setRentals((prev) => {
      const stillExists = prev.some((r) => r.id === (saved?.id || rentalData.id));
      if (stillExists) {
        return prev.map((r) => (r.id === (saved?.id || rentalData.id) ? { ...r, ...saved } : r));
      }
      return [saved || rentalData, ...prev];
    });

    await refreshVehicles();

    auditApi.appendAuditLog({
      action: 'Rental Agreement Saved',
      module: 'Rentals',
      details: `Rental contract ${rentalData.id || ''} saved for ${rentalData.customer || rentalData.driver || 'Driver'}`
    });
    return saved;
  }, [rentals, refreshVehicles]);

  const updateRental = useCallback(async (rentalId, patch) => {
    const current = rentals.find((r) => r.id === rentalId) || {};
    const optimistic = { ...current, ...patch };
    setRentals((prev) => prev.map((r) => (r.id === rentalId ? optimistic : r)));

    let saved = optimistic;
    try {
      const apiSaved = await rentalsApi.updateRental(rentalId, optimistic);
      if (apiSaved) {
        saved = apiSaved;
        setRentals((prev) => prev.map((r) => (r.id === rentalId ? { ...r, ...apiSaved } : r)));
      }
      await refreshVehicles();
    } catch (err) {
      console.error('Failed to update rental in database:', err);
    }
    return saved;
  }, [rentals, refreshVehicles]);

  const deleteRental = useCallback(async (rentalId) => {
    setRentals((prev) => prev.filter((r) => r.id !== rentalId));
    await rentalsApi.deleteRental(rentalId).catch(console.error);
    await refreshVehicles();
    auditApi.appendAuditLog({
      action: 'Rental Contract Removed',
      module: 'Rentals',
      details: `Rental contract ${rentalId} permanently removed from database.`
    });
  }, [refreshVehicles]);

  // Helper: Add inspection record (e.g. check-out pickup or check-in return)
  const addInspection = useCallback((inspectionData) => {
    setInspections((prev) => [inspectionData, ...prev]);
    inspectionsApi.createInspection(inspectionData).catch(console.error);
    auditApi.appendAuditLog({
      action: 'Vehicle Inspection Completed',
      module: 'Inspections',
      details: `Inspection logged for ${inspectionData.vehicle || inspectionData.vehicleId}`
    });
  }, []);

  // Entity resolvers
  const resolveVehicle = useCallback(
    (rentalOrVehicleRef) => {
      if (!rentalOrVehicleRef) return null;
      const ref =
        typeof rentalOrVehicleRef === 'string'
          ? rentalOrVehicleRef
          : rentalOrVehicleRef.vehicleId || rentalOrVehicleRef.vehicle;
      if (!ref) return null;

      return (
        vehicles.find(
          (v) =>
            v.id === ref ||
            v.plate === ref ||
            v.name.toLowerCase() === ref.toLowerCase() ||
            ref.includes(v.plate) ||
            ref.includes(v.name)
        ) || null
      );
    },
    [vehicles]
  );

  const resolveDriver = useCallback(
    (rentalOrDriverRef) => {
      if (!rentalOrDriverRef) return null;
      const ref =
        typeof rentalOrDriverRef === 'string'
          ? rentalOrDriverRef
          : rentalOrDriverRef.driverId || rentalOrDriverRef.driver;
      if (!ref) return null;

      return (
        drivers.find(
          (d) =>
            d.id === ref ||
            d.name.toLowerCase() === ref.toLowerCase() ||
            ref.includes(d.name)
        ) || null
      );
    },
    [drivers]
  );

  const resolveRental = useCallback(
    (rentalId) => {
      if (!rentalId) return null;
      return rentals.find((r) => r.id === rentalId) || null;
    },
    [rentals]
  );

  const value = useMemo(
    () => ({
      rentals,
      setRentals,
      saveRental,
      updateRental,
      deleteRental,
      vehicles,
      setVehicles,
      refreshVehicles,
      updateVehicleStatus,
      drivers,
      setDrivers,
      refreshDrivers,
      updateDriverVehicle,
      inspections,
      setInspections,
      addInspection,
      accidents,
      setAccidents,
      resolveVehicle,
      resolveDriver,
      resolveRental,
      isLoading,
      error
    }),
    [
      rentals,
      vehicles,
      drivers,
      inspections,
      accidents,
      saveRental,
      updateRental,
      deleteRental,
      refreshVehicles,
      updateVehicleStatus,
      refreshDrivers,
      updateDriverVehicle,
      addInspection,
      resolveVehicle,
      resolveDriver,
      resolveRental,
      isLoading,
      error
    ]
  );

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}

// Hook with safe fallback
export function useFleet() {
  const context = useContext(FleetContext);
  if (!context) {
    return {
      rentals: initialRentals,
      setRentals: () => {},
      saveRental: () => {},
      updateRental: () => {},
      deleteRental: () => {},
      vehicles: initialVehicles,
      setVehicles: () => {},
      refreshVehicles: async () => {},
      updateVehicleStatus: () => {},
      drivers: initialDrivers,
      setDrivers: () => {},
      refreshDrivers: async () => {},
      updateDriverVehicle: () => {},
      inspections: initialInspections,
      setInspections: () => {},
      addInspection: () => {},
      accidents: initialAccidents,
      setAccidents: () => {},
      resolveVehicle: () => null,
      resolveDriver: () => null,
      resolveRental: () => null,
      isLoading: false,
      error: null
    };
  }
  return context;
}
