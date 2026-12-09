// Tests for the stack (LIFO) and queue (FIFO) parking simulators.

import { beforeEach, describe, expect, it } from 'vitest';
import {
  ParkingAction as StackAction,
  ParkingStackManager,
} from '@/core/dsa/parkingStack';
import {
  ParkingAction as QueueAction,
  ParkingQueueManager,
} from '@/core/dsa/parkingQueue';

// Add n cars with auto IDs (#1, #2, ...).
const fillStack = (m: ParkingStackManager, n: number) => {
  for (let i = 0; i < n; i++) m.arrive();
};
const fillQueue = (m: ParkingQueueManager, n: number) => {
  for (let i = 0; i < n; i++) m.enqueue();
};

describe('TC-PARKING: ParkingStackManager (LIFO)', () => {
  let stack: ParkingStackManager;
  beforeEach(() => {
    stack = new ParkingStackManager();
  });

  describe('arrive', () => {
    it('auto-assigns sequential IDs and pushes to the top', () => {
      expect(stack.arrive()).toBe(true);
      expect(stack.arrive()).toBe(true);
      expect(stack.getStack()).toEqual(['#1', '#2']);
    });

    it('trims custom IDs and does not consume the auto-ID counter', () => {
      stack.arrive('  ABC-123  ');
      stack.arrive();
      expect(stack.getStack()).toEqual(['ABC-123', '#1']);
    });

    it('rejects a duplicate vehicle and logs REJECTED', () => {
      stack.arrive('X');
      expect(stack.arrive('X')).toBe(false);
      expect(stack.getStack()).toEqual(['X']);
      const last = stack.getSnapshots().at(-1)!;
      expect(last.action).toBe(StackAction.REJECTED);
      expect(last.message).toMatch(/already parked/);
    });

    it('rejects the 11th car (overflow) and leaves 10 parked', () => {
      fillStack(stack, 10);
      expect(stack.arrive()).toBe(false);
      expect(stack.getStack()).toHaveLength(10);
      const last = stack.getSnapshots().at(-1)!;
      expect(last.action).toBe(StackAction.REJECTED);
      expect(last.message).toMatch(/maximum capacity \(10/);
    });

    it('records an ARRIVE snapshot with the slot index', () => {
      stack.arrive();
      stack.arrive();
      const last = stack.getSnapshots().at(-1)!;
      expect(last).toMatchObject({
        action: StackAction.ARRIVE,
        vehicleNumber: '#2',
        slotIndex: 1,
        stack: ['#1', '#2'],
      });
    });
  });

  describe('depart', () => {
    it('rejects departing a car that is not parked (empty garage)', () => {
      expect(stack.depart('#1')).toBe(false);
      const last = stack.getSnapshots().at(-1)!;
      expect(last.action).toBe(StackAction.REJECTED);
      expect(last.message).toMatch(/not currently parked/);
    });

    it('departs the top car with no temporary exits', () => {
      fillStack(stack, 3);
      expect(stack.depart('#3')).toBe(true);
      expect(stack.getStack()).toEqual(['#1', '#2']);
      const actions = stack.getSnapshots().map((s) => s.action);
      expect(actions).not.toContain(StackAction.TEMP_EXIT);
      expect(actions).not.toContain(StackAction.RE_ENTER);
    });

    // #4, #3, #2 step out, then return in order.
    it('extracts the bottom car: blockers exit then re-enter in original order', () => {
      fillStack(stack, 4);
      expect(stack.depart('#1')).toBe(true);
      expect(stack.getStack()).toEqual(['#2', '#3', '#4']);

      const snaps = stack.getSnapshots();
      const count = (a: StackAction) => snaps.filter((s) => s.action === a).length;
      expect(count(StackAction.TEMP_EXIT)).toBe(3);
      expect(count(StackAction.DEPART)).toBe(1);
      expect(count(StackAction.RE_ENTER)).toBe(3);

      const exits = snaps.filter((s) => s.action === StackAction.TEMP_EXIT).map((s) => s.vehicleNumber);
      expect(exits).toEqual(['#4', '#3', '#2']);
      const reEnters = snaps.filter((s) => s.action === StackAction.RE_ENTER).map((s) => s.vehicleNumber);
      expect(reEnters).toEqual(['#2', '#3', '#4']);
    });

    it('numbers snapshot steps sequentially from 0', () => {
      fillStack(stack, 3);
      stack.depart('#1');
      stack.getSnapshots().forEach((s, i) => expect(s.step).toBe(i));
    });
  });

  describe('returnDeparted', () => {
    it('rejects a vehicle never recorded as departed', () => {
      expect(stack.returnDeparted('#9')).toBe(false);
      expect(stack.getSnapshots().at(-1)!.message).toMatch(/not recorded as a departed/);
    });

    // Returning cars go on top.
    it('lets a departed vehicle re-park on top and clears its departed record', () => {
      fillStack(stack, 3);
      stack.depart('#2');
      expect(stack.getDepartedVehicles()).toEqual(['#2']);
      expect(stack.returnDeparted(' #2 ')).toBe(true);
      expect(stack.getStack()).toEqual(['#1', '#3', '#2']);
      expect(stack.getDepartedVehicles()).toEqual([]);
    });

    it('rejects a return when the garage is full', () => {
      fillStack(stack, 10);
      stack.depart('#10');
      stack.arrive('FILLER');
      expect(stack.getStack()).toHaveLength(10);
      expect(stack.returnDeparted('#10')).toBe(false);
      expect(stack.getSnapshots().at(-1)!.message).toMatch(/maximum capacity/);
    });
  });

  it('getStack / getSnapshots return defensive copies', () => {
    stack.arrive();
    stack.getStack().push('HACK');
    stack.getSnapshots().length = 0;
    expect(stack.getStack()).toEqual(['#1']);
    expect(stack.getSnapshots()).toHaveLength(1);
  });

  it('reset clears everything, including the ID counter', () => {
    fillStack(stack, 3);
    stack.depart('#1');
    stack.reset();
    expect(stack.getStack()).toEqual([]);
    expect(stack.getSnapshots()).toEqual([]);
    expect(stack.getDepartedVehicles()).toEqual([]);
    stack.arrive();
    expect(stack.getStack()).toEqual(['#1']);
    expect(stack.getSnapshots()[0].step).toBe(0);
  });
});

describe('TC-PARKING: ParkingQueueManager (FIFO)', () => {
  let queue: ParkingQueueManager;
  beforeEach(() => {
    queue = new ParkingQueueManager();
  });

  describe('enqueue', () => {
    it('adds to the back with sequential IDs', () => {
      expect(queue.enqueue()).toEqual({ success: true, vehicleId: '#1' });
      expect(queue.enqueue()).toEqual({ success: true, vehicleId: '#2' });
      expect(queue.getQueue()).toEqual(['#1', '#2']);
    });

    it('custom IDs are trimmed and do not advance the auto counter', () => {
      queue.enqueue(' PLATE ');
      expect(queue.enqueue().vehicleId).toBe('#1');
      expect(queue.getQueue()).toEqual(['PLATE', '#1']);
    });

    it('rejects duplicates', () => {
      queue.enqueue('X');
      const res = queue.enqueue('X');
      expect(res.success).toBe(false);
      expect(res.message).toMatch(/already in the queue/);
      expect(queue.getQueue()).toEqual(['X']);
      expect(queue.getSnapshots().at(-1)!.action).toBe(QueueAction.REJECTED);
    });

    it('rejects when at max capacity (overflow)', () => {
      fillQueue(queue, 10);
      const res = queue.enqueue();
      expect(res.success).toBe(false);
      expect(res.message).toMatch(/maximum capacity \(10/);
      expect(queue.getQueue()).toHaveLength(10);
      expect(queue.getSnapshots().at(-1)!.action).toBe(QueueAction.REJECTED);
    });
  });

  describe('dequeueFront', () => {
    it('fails on an empty queue and logs REJECTED', () => {
      const res = queue.dequeueFront();
      expect(res.success).toBe(false);
      expect(res.message).toMatch(/empty/);
      expect(queue.getSnapshots().at(-1)!.action).toBe(QueueAction.REJECTED);
    });

    it('serves vehicles in FIFO order', () => {
      fillQueue(queue, 3);
      expect(queue.dequeueFront().servedVehicle).toBe('#1');
      expect(queue.dequeueFront().servedVehicle).toBe('#2');
      expect(queue.getQueue()).toEqual(['#3']);
    });

    it('can be emptied then rejects again', () => {
      queue.enqueue();
      queue.dequeueFront();
      expect(queue.dequeueFront().success).toBe(false);
    });
  });

  describe('departSpecific', () => {
    it('rejects a vehicle that is not queued', () => {
      fillQueue(queue, 2);
      const res = queue.departSpecific('#99');
      expect(res.success).toBe(false);
      expect(res.message).toMatch(/not in the queue/);
    });

    it('back vehicle departs directly with no rotation', () => {
      fillQueue(queue, 3);
      expect(queue.departSpecific('#3').success).toBe(true);
      expect(queue.getQueue()).toEqual(['#1', '#2']);
      const actions = queue.getSnapshots().map((s) => s.action);
      expect(actions).not.toContain(QueueAction.TEMP_EXIT);
    });

    it('a single-vehicle queue departs directly', () => {
      queue.enqueue();
      expect(queue.departSpecific('#1').success).toBe(true);
      expect(queue.getQueue()).toEqual([]);
    });

    it('front vehicle departs with zero displacements', () => {
      fillQueue(queue, 4);
      queue.departSpecific('#1');
      expect(queue.getQueue()).toEqual(['#2', '#3', '#4']);
      expect(queue.getSnapshots().some((s) => s.action === QueueAction.TEMP_EXIT)).toBe(false);
    });

    // #1 steps out and rejoins at the back.
    it('middle vehicle: vehicles ahead rotate to the back (cyclic)', () => {
      fillQueue(queue, 4);
      queue.departSpecific('#2');
      expect(queue.getQueue()).toEqual(['#3', '#4', '#1']);
      const snaps = queue.getSnapshots();
      expect(snaps.filter((s) => s.action === QueueAction.TEMP_EXIT).map((s) => s.vehicleNumber)).toEqual(['#1']);
      expect(snaps.filter((s) => s.action === QueueAction.RE_ENTER).map((s) => s.vehicleNumber)).toEqual(['#1']);
    });

    it('extracting #4 of 6 rotates #1-#3 behind #5,#6', () => {
      fillQueue(queue, 6);
      queue.departSpecific('#4');
      expect(queue.getQueue()).toEqual(['#5', '#6', '#1', '#2', '#3']);
    });

    it('departsSpecific alias behaves identically', () => {
      fillQueue(queue, 3);
      expect(queue.departsSpecific('#2').success).toBe(true);
      expect(queue.getQueue()).toEqual(['#3', '#1']);
    });
  });

  it('getQueue / getSnapshots return defensive copies', () => {
    queue.enqueue();
    queue.getQueue().push('HACK');
    expect(queue.getQueue()).toEqual(['#1']);
  });

  it('reset clears queue, snapshots, step and ID counter', () => {
    fillQueue(queue, 3);
    queue.reset();
    expect(queue.getQueue()).toEqual([]);
    expect(queue.getSnapshots()).toEqual([]);
    expect(queue.enqueue().vehicleId).toBe('#1');
    expect(queue.getSnapshots()[0].step).toBe(0);
  });
});

/* ---------- Test-plan coverage: duplicate/missing IDs, snapshots, temporary alley moves ---------- */

describe('TC-PARKING: stack IDs, snapshots and alley moves', () => {
  it('an empty-string custom ID falls back to an auto-assigned ID', () => {
    const m = new ParkingStackManager();
    expect(m.arrive('')).toBe(true);
    expect(m.getStack()).toEqual(['#1']);
  });

  it.todo('rejects whitespace-only custom IDs (currently trimmed to an empty-string ID and accepted)');

  it('depart trims the target ID', () => {
    const m = new ParkingStackManager();
    fillStack(m, 2);
    expect(m.depart(' #1 ')).toBe(true);
    expect(m.getStack()).toEqual(['#2']);
  });

  it('a rejected arrival leaves the stack unchanged but still consumes a step', () => {
    const m = new ParkingStackManager();
    m.arrive();
    m.arrive('#1'); // duplicate
    expect(m.getStack()).toEqual(['#1']);
    expect(m.getSnapshots().map((s) => s.step)).toEqual([0, 1]);
  });

  // [action, vehicle, slot, stack]
  it('records the full temporary-alley sequence when extracting the bottom car', () => {
    const m = new ParkingStackManager();
    fillStack(m, 4);
    m.depart('#1');
    const tail = m.getSnapshots().slice(4).map((s) => [s.action, s.vehicleNumber, s.slotIndex, s.stack]);
    expect(tail).toEqual([
      [StackAction.TEMP_EXIT, '#4', 3, ['#1', '#2', '#3']],
      [StackAction.TEMP_EXIT, '#3', 2, ['#1', '#2']],
      [StackAction.TEMP_EXIT, '#2', 1, ['#1']],
      [StackAction.DEPART, '#1', 0, []],
      [StackAction.RE_ENTER, '#2', 0, ['#2']],
      [StackAction.RE_ENTER, '#3', 1, ['#2', '#3']],
      [StackAction.RE_ENTER, '#4', 2, ['#2', '#3', '#4']],
    ]);
  });

  it('snapshots keep their own copy of the stack (later moves do not change them)', () => {
    const m = new ParkingStackManager();
    m.arrive();
    m.arrive();
    m.depart('#1');
    expect(m.getSnapshots()[0].stack).toEqual(['#1']);
    expect(m.getSnapshots()[1].stack).toEqual(['#1', '#2']);
  });
});

describe('TC-PARKING: queue IDs, snapshots and rotation', () => {
  it('an empty-string custom ID falls back to an auto-assigned ID', () => {
    const q = new ParkingQueueManager();
    expect(q.enqueue('').vehicleId).toBe('#1');
  });

  it.todo('rejects whitespace-only custom IDs (currently trimmed to an empty-string ID and accepted)');

  it('departSpecific trims the target ID', () => {
    const q = new ParkingQueueManager();
    fillQueue(q, 3);
    expect(q.departSpecific(' #3 ').success).toBe(true);
    expect(q.getQueue()).toEqual(['#1', '#2']);
  });

  it('an empty dequeue is logged as REJECTED with no vehicle and still consumes a step', () => {
    const q = new ParkingQueueManager();
    q.dequeueFront();
    const [snap] = q.getSnapshots();
    expect(snap).toMatchObject({ step: 0, action: QueueAction.REJECTED, vehicleNumber: undefined });
  });

  // [action, vehicle, slot, queue]
  it('records the full rotation sequence when a middle vehicle departs', () => {
    const q = new ParkingQueueManager();
    fillQueue(q, 4);
    q.departSpecific('#2');
    const tail = q.getSnapshots().slice(4).map((s) => [s.action, s.vehicleNumber, s.slotIndex, s.queue]);
    expect(tail).toEqual([
      [QueueAction.DEPART, '#2', 1, ['#1', '#2', '#3', '#4']],
      [QueueAction.TEMP_EXIT, '#1', undefined, ['#2', '#3', '#4']],
      [QueueAction.DEPART, '#2', 0, ['#3', '#4']],
      [QueueAction.RE_ENTER, '#1', 2, ['#3', '#4', '#1']],
    ]);
  });

  it('snapshots keep their own copy of the queue', () => {
    const q = new ParkingQueueManager();
    q.enqueue();
    q.enqueue();
    q.dequeueFront();
    expect(q.getSnapshots()[0].queue).toEqual(['#1']);
    expect(q.getSnapshots()[1].queue).toEqual(['#1', '#2']);
  });
});
