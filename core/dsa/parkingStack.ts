export enum ParkingAction {
  ARRIVE = 'ARRIVE',
  TEMP_EXIT = 'TEMP_EXIT',
  DEPART = 'DEPART',
  RE_ENTER = 'RE_ENTER',
  REJECTED = 'REJECTED'
}

export interface ParkingLogSnapshot {
  step: number;
  action: ParkingAction;
  vehicleNumber?: string;
  slotIndex?: number;
  message: string;
  stack: string[];
}

export class ParkingStackManager {
  private stack: string[] = []; // top of stack is stack[stack.length - 1] (nearest exit)
  private departedVehicles: Set<string> = new Set();
  private readonly maxCapacity: number = 10;
  public snapshots: ParkingLogSnapshot[] = [];
  private stepCounter: number = 0;
  private nextVehicleIdNum: number = 1;

  constructor() {
    // Removed initial dummy snapshots as per requirements
  }

  private recordSnapshot(
    action: ParkingAction,
    vehicleNumber?: string,
    slotIndex?: number,
    message: string = ""
  ): void {
    this.snapshots.push({
      step: this.stepCounter++,
      action,
      vehicleNumber,
      slotIndex,
      message,
      stack: [...this.stack]
    });
  }

  /**
   * Parks a vehicle into the garage stack with duplicate check and string vehicle ID.
   */
  public arrive(customVehicleId?: string): boolean {
    const vehicleId = customVehicleId ? customVehicleId.trim() : `#${this.nextVehicleIdNum}`;

    if (this.stack.includes(vehicleId)) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        vehicleId,
        this.stack.indexOf(vehicleId),
        `[Rejected] Vehicle ${vehicleId} is already parked in the garage.`
      );
      return false;
    }

    if (this.stack.length >= this.maxCapacity) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        vehicleId,
        this.stack.length,
        `[Rejected] Cannot park ${vehicleId}: Garage has reached maximum capacity (${this.maxCapacity} cars).`
      );
      return false;
    }

    this.stack.push(vehicleId);
    const slotIndex = this.stack.length - 1;
    this.recordSnapshot(
      ParkingAction.ARRIVE,
      vehicleId,
      slotIndex,
      `Car ${vehicleId} arrived and parked at the top slot (Position ${this.stack.length} / nearest exit).`
    );
    if (!customVehicleId) {
      this.nextVehicleIdNum++;
    }
    return true;
  }

  /**
   * Removes a specific target vehicle from the stack.
   */
  public depart(targetVehicleId: string): boolean {
    const vehicleId = targetVehicleId.trim();
    const index = this.stack.indexOf(vehicleId);

    if (index === -1) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        vehicleId,
        undefined,
        `[Rejected] Car ${vehicleId} is not currently parked in the garage.`
      );
      return false;
    }

    const tempBuffer: string[] = [];

    while (this.stack.length > 0) {
      const topCar = this.stack.pop()!;
      if (topCar === vehicleId) {
        break;
      }
      tempBuffer.push(topCar);
      this.recordSnapshot(
        ParkingAction.TEMP_EXIT,
        topCar,
        this.stack.length,
        `Car ${topCar} temporarily exited to street/alley to clear path for ${vehicleId}.`
      );
    }

    this.departedVehicles.add(vehicleId);
    this.recordSnapshot(
      ParkingAction.DEPART,
      vehicleId,
      this.stack.length,
      `Target vehicle ${vehicleId} successfully departed from the garage.`
    );

    while (tempBuffer.length > 0) {
      const returningVehicle = tempBuffer.pop()!;
      this.stack.push(returningVehicle);
      this.recordSnapshot(
        ParkingAction.RE_ENTER,
        returningVehicle,
        this.stack.length - 1,
        `Vehicle ${returningVehicle} re-entered the garage stack into the top slot sequence.`
      );
    }

    return true;
  }

  /**
   * Allows a previously departed vehicle to go back into the garage stack.
   */
  public returnDeparted(vehicleId: string): boolean {
    const trimmedId = vehicleId.trim();

    if (!this.departedVehicles.has(trimmedId)) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        trimmedId,
        undefined,
        `[Rejected] Vehicle ${trimmedId} was not recorded as a departed vehicle.`
      );
      return false;
    }

    if (this.stack.includes(trimmedId)) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        trimmedId,
        this.stack.indexOf(trimmedId),
        `[Rejected] Vehicle ${trimmedId} is already parked in the garage.`
      );
      return false;
    }

    if (this.stack.length >= this.maxCapacity) {
      this.recordSnapshot(
        ParkingAction.REJECTED,
        trimmedId,
        this.stack.length,
        `[Rejected] Cannot return ${trimmedId}: Garage is at maximum capacity (${this.maxCapacity} cars).`
      );
      return false;
    }

    this.departedVehicles.delete(trimmedId);
    this.stack.push(trimmedId);
    const slotIndex = this.stack.length - 1;
    this.recordSnapshot(
      ParkingAction.ARRIVE,
      trimmedId,
      slotIndex,
      `Departed vehicle ${trimmedId} went back in and parked at the top slot (Position ${this.stack.length} / nearest exit).`
    );
    return true;
  }

  public getDepartedVehicles(): string[] {
return Array.from(this.departedVehicles);
  }

  public getStack(): string[] {
    return [...this.stack];
  }

  public getSnapshots(): ParkingLogSnapshot[] {
    return [...this.snapshots];
  }

  public reset(): void {
    this.stack = [];
    this.departedVehicles.clear();
    this.snapshots = [];
    this.stepCounter = 0;
    this.nextVehicleIdNum = 1;
  }
}