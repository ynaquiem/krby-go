export enum ParkingStackAction {
  ARRIVE = 'ARRIVE',
  TEMP_EXIT = 'TEMP_EXIT',
  DEPART = 'DEPART',
  RE_ENTER = 'RE_ENTER',
  REJECTED = 'REJECTED'
}

export interface ParkingLogSnapshot {
  step: number;
  action: ParkingStackAction;
  vehicleNumber?: number;
  slotIndex?: number;
  message: string;
  stack: string[];
}

export class ParkingStackManager {
  private stack: string[] = []; // top of stack is stack[stack.length - 1] (nearest to exit)
  private readonly maxCapacity: number = 10;
  public snapshots: ParkingLogSnapshot[] = [];
  private stepCounter: number = 0;

  constructor() {
    this.recordSnapshot(
      ParkingStackAction.ARRIVE,
      undefined,
      undefined,
      "Initialized empty 10-slot LIFO Parking Stack."
    );
  }

  private recordSnapshot(
    action: ParkingStackAction,
    vehicleNumber?: number,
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

  /*
   * Attempts to park a vehicle into the stack.
   * Enforces max capacity of 10. Rejects immediately without mutating the stack if full,
   * emitting a REJECTED step snapshot.
   */
  public arrive(vehicleId: string): boolean {
    const numericMatch = vehicleId.match(/\d+/);
    const vehicleNumber = numericMatch ? parseInt(numericMatch[0], 10) : undefined;

    if (this.stack.length >= this.maxCapacity) {
      this.recordSnapshot(
        ParkingStackAction.REJECTED,
        vehicleNumber,
        this.stack.length,
        `[Rejected] Cannot park ${vehicleId}: Garage has reached maximum capacity (${this.maxCapacity} vehicles).`
      );
      return false;
    }

    this.stack.push(vehicleId);
    const slotIndex = this.stack.length - 1;
    this.recordSnapshot(
      ParkingStackAction.ARRIVE,
      vehicleNumber,
      slotIndex,
      `Vehicle ${vehicleId} arrived and parked at the top slot (Position ${this.stack.length} / nearest exit).`
    );
    return true;
  }

  /*
   * Removes a specific target vehicle from the stack.
   * 1. Blocking vehicle above it temporarily exit (TEMP_EXIT).
   * 2. Target vehicle departs permanently (DEPART).
   * 3. Blocking vehicle push back into the stack as fresh top entries (RE_ENTER).
   */
  public depart(targetVehicleId: string): boolean {
    const index = this.stack.indexOf(targetVehicleId);
    const numericMatch = targetVehicleId.match(/\d+/);
    const vehicleNumber = numericMatch ? parseInt(numericMatch[0], 10) : undefined;

    if (index === -1) {
      this.recordSnapshot(
        ParkingStackAction.REJECTED,
        vehicleNumber,
        undefined,
        `[Rejected] Vehicle ${targetVehicleId} is not currently parked in the garage.`
      );
      return false;
    }

    const tempBuffer: string[] = [];

    // Step 1: Pop blocking vehicles out to temporary alley
    while (this.stack.length > 0) {
      const topVehicle = this.stack.pop()!;
      if (topVehicle === targetVehicleId) {
        break;
      }
      tempBuffer.push(topVehicle);
      const topNumMatch = topVehicle.match(/\d+/);
      const topVehNum = topNumMatch ? parseInt(topNumMatch[0], 10) : undefined;
      this.recordSnapshot(
        ParkingStackAction.TEMP_EXIT,
        topVehNum,
        this.stack.length,
        `Vehicle ${topVehicle} temporarily exited to the street/alley to clear the path.`
      );
    }

    // Step 2: Target vehicle departs from garage
    this.recordSnapshot(
      ParkingStackAction.DEPART,
      vehicleNumber,
      this.stack.length,
      `Target vehicle ${targetVehicleId} successfully departed from the garage.`
    );

    // Step 3: Restore blocking vehicles back into the stack (RE_ENTER)
    while (tempBuffer.length > 0) {
      const returningVehicle = tempBuffer.pop()!;
      this.stack.push(returningVehicle);
      const retNumMatch = returningVehicle.match(/\d+/);
      const retVehNum = retNumMatch ? parseInt(retNumMatch[0], 10) : undefined;
      this.recordSnapshot(
        ParkingStackAction.RE_ENTER,
        retVehNum,
        this.stack.length - 1,
        `Vehicle ${returningVehicle} re-entered the garage stack into the top slot sequence.`
      );
    }

    return true;
  }

  public getStack(): string[] {
    return [...this.stack];
  }

  public reset(): void {
    this.stack = [];
    this.snapshots = [];
    this.stepCounter = 0;
    this.recordSnapshot(
      ParkingStackAction.ARRIVE,
      undefined,
      undefined,
      "Reset parking stack manager."
    );
  }
}