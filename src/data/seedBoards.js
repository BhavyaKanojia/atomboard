/**
 * Seed data generator for AtomBoard.
 * Uses relative date offsets so overdue/upcoming indicators stay realistic
 * whenever demo data is initialized or reset.
 */

export const PRIORITY_OPTIONS = ['Critical', 'High', 'Medium', 'Low']

export const DEFAULT_DOMAIN_TAGS = [
  'Simulation',
  'Control Plane',
  'Firmware',
  'Docs',
  'Bug',
  'Telemetry',
  'Calibration',
]

function offsetDateISO(daysFromToday) {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function createSeedState() {
  return {
    version: 1,
    activeBoardId: 'board-core-runtime',
    boards: [
      {
        id: 'board-core-runtime',
        title: 'Core Runtime Sprint',
        description: 'Distributed scheduler, state-sync telemetry, and deterministic simulation runtime.',
        listIds: [
          'list-cr-backlog',
          'list-cr-progress',
          'list-cr-qa',
          'list-cr-done',
        ],
      },
      {
        id: 'board-hw-calibration',
        title: 'Hardware Calibration & Bench Tests',
        description: 'IMU drift profiling, thermal chamber sweeps, and HIL bench sign-offs.',
        listIds: [
          'list-hw-queue',
          'list-hw-rig',
          'list-hw-qa',
          'list-hw-done',
        ],
      },
    ],
    lists: {
      'list-cr-backlog': {
        id: 'list-cr-backlog',
        boardId: 'board-core-runtime',
        title: 'Backlog',
        cardIds: ['card-cr-1', 'card-cr-2'],
      },
      'list-cr-progress': {
        id: 'list-cr-progress',
        boardId: 'board-core-runtime',
        title: 'In Progress',
        cardIds: ['card-cr-3', 'card-cr-4'],
      },
      'list-cr-qa': {
        id: 'list-cr-qa',
        boardId: 'board-core-runtime',
        title: 'Verification / QA',
        cardIds: ['card-cr-5'],
      },
      'list-cr-done': {
        id: 'list-cr-done',
        boardId: 'board-core-runtime',
        title: 'Done',
        cardIds: ['card-cr-6'],
      },
      'list-hw-queue': {
        id: 'list-hw-queue',
        boardId: 'board-hw-calibration',
        title: 'Backlog',
        cardIds: ['card-hw-1'],
      },
      'list-hw-rig': {
        id: 'list-hw-rig',
        boardId: 'board-hw-calibration',
        title: 'In Progress',
        cardIds: ['card-hw-2'],
      },
      'list-hw-qa': {
        id: 'list-hw-qa',
        boardId: 'board-hw-calibration',
        title: 'Verification / QA',
        cardIds: ['card-hw-3'],
      },
      'list-hw-done': {
        id: 'list-hw-done',
        boardId: 'board-hw-calibration',
        title: 'Done',
        cardIds: [],
      },
    },
    cards: {
      'card-cr-1': {
        id: 'card-cr-1',
        title: 'Deterministic step-clock jitter guard',
        description:
          'Add monotonic tick-drift assertions in the discrete-event physics kernel so multi-node replays stay bit-identical across x86 and ARM64.',
        priority: 'High',
        tags: ['Simulation', 'Control Plane'],
        dueDate: offsetDateISO(4),
        checklist: [
          { id: 'chk-cr-1a', text: 'Define max tick skew threshold', done: true },
          { id: 'chk-cr-1b', text: 'Wire drift telemetry counter', done: false },
          { id: 'chk-cr-1c', text: 'Run 10k-cycle soak test', done: false },
        ],
        createdAt: '2026-11-28T09:00:00.000Z',
      },
      'card-cr-2': {
        id: 'card-cr-2',
        title: 'Document gRPC control-plane backpressure spec',
        description:
          'Publish sequence diagrams and credit-window limits for telemetry subscribers connecting over lossy WAN links.',
        priority: 'Low',
        tags: ['Docs', 'Control Plane'],
        dueDate: offsetDateISO(7),
        checklist: [
          { id: 'chk-cr-2a', text: 'Draft credit-window state machine', done: true },
          { id: 'chk-cr-2b', text: 'Add failure mode examples', done: false },
        ],
        createdAt: '2026-11-29T11:30:00.000Z',
      },
      'card-cr-3': {
        id: 'card-cr-3',
        title: 'Fix ring-buffer wraparound race on telemetry flush',
        description:
          'Under >40k msg/s burst load, consumer pointer can overtake producer slot during checkpoint snapshot. Switch to acquire/release atomic cursor.',
        priority: 'Critical',
        tags: ['Bug', 'Control Plane', 'Telemetry'],
        dueDate: offsetDateISO(-2),
        checklist: [
          { id: 'chk-cr-3a', text: 'Reproduce race in ThreadSanitizer', done: true },
          { id: 'chk-cr-3b', text: 'Patch atomic cursor fence', done: true },
          { id: 'chk-cr-3c', text: 'Verify zero dropped frames at 50k msg/s', done: false },
          { id: 'chk-cr-3d', text: 'Merge regression test', done: false },
        ],
        createdAt: '2026-11-25T14:15:00.000Z',
      },
      'card-cr-4': {
        id: 'card-cr-4',
        title: 'Zero-copy shared-memory bridge for solver workers',
        description:
          'Eliminate JSON serialization overhead between coordinator and C++ solver workers via fixed-size mmap ring descriptors.',
        priority: 'High',
        tags: ['Simulation'],
        dueDate: offsetDateISO(2),
        checklist: [
          { id: 'chk-cr-4a', text: 'Benchmark baseline IPC latency', done: true },
          { id: 'chk-cr-4b', text: 'Implement mmap descriptor layout', done: true },
          { id: 'chk-cr-4c', text: 'Handle worker crash cleanup', done: false },
        ],
        createdAt: '2026-11-26T16:40:00.000Z',
      },
      'card-cr-5': {
        id: 'card-cr-5',
        title: 'Validate watchdog failover under packet-loss fault injection',
        description:
          'Run automated chaos suite with 15% packet drop and verify leader lease handoff completes under 350ms.',
        priority: 'Critical',
        tags: ['Control Plane', 'Simulation'],
        dueDate: offsetDateISO(-1),
        checklist: [
          { id: 'chk-cr-5a', text: 'Configure tc-netem fault profile', done: true },
          { id: 'chk-cr-5b', text: 'Capture p99 failover latency', done: true },
          { id: 'chk-cr-5c', text: 'Sign off QA report', done: false },
        ],
        createdAt: '2026-11-24T08:20:00.000Z',
      },
      'card-cr-6': {
        id: 'card-cr-6',
        title: 'Upgrade deterministic PRNG seed propagation',
        description:
          'Propagate root experiment seed down to every worker shard and embed seed hash in artifact metadata.',
        priority: 'Medium',
        tags: ['Simulation', 'Docs'],
        dueDate: offsetDateISO(-3),
        checklist: [
          { id: 'chk-cr-6a', text: 'Add seed hash to manifest', done: true },
          { id: 'chk-cr-6b', text: 'Verify replay parity', done: true },
        ],
        createdAt: '2026-11-20T10:00:00.000Z',
      },
      'card-hw-1': {
        id: 'card-hw-1',
        title: '6-axis IMU thermal drift sweep (-10°C to +65°C)',
        description:
          'Collect Allan variance curves across 5 temperature plateaus and fit second-order bias compensation coefficients.',
        priority: 'High',
        tags: ['Calibration', 'Firmware'],
        dueDate: offsetDateISO(3),
        checklist: [
          { id: 'chk-hw-1a', text: 'Mount unit on thermal chamber plate', done: true },
          { id: 'chk-hw-1b', text: 'Log 4-hour plateau samples', done: false },
          { id: 'chk-hw-1c', text: 'Commit LUT to EEPROM image', done: false },
        ],
        createdAt: '2026-11-27T12:00:00.000Z',
      },
      'card-hw-2': {
        id: 'card-hw-2',
        title: 'Resolve SPI DMA framing glitch on Rev-C carrier board',
        description:
          'Logic analyzer shows occasional CS de-assertion 180ns early during 24MHz burst reads from ADC bank B.',
        priority: 'Critical',
        tags: ['Firmware', 'Bug'],
        dueDate: offsetDateISO(-1),
        checklist: [
          { id: 'chk-hw-2a', text: 'Capture Saleae trace at 100MS/s', done: true },
          { id: 'chk-hw-2b', text: 'Adjust DMA TX/RX teardown delay', done: false },
          { id: 'chk-hw-2c', text: 'Verify 1M clean SPI frames', done: false },
        ],
        createdAt: '2026-11-26T09:45:00.000Z',
      },
      'card-hw-3': {
        id: 'card-hw-3',
        title: 'HIL power-rail brownout recovery bench test',
        description:
          'Pulse 24V bus down to 14.5V for 40ms and confirm brownout ISR safely parks actuators and persists fault log.',
        priority: 'Medium',
        tags: ['Calibration', 'Telemetry'],
        dueDate: offsetDateISO(1),
        checklist: [
          { id: 'chk-hw-3a', text: 'Program programmable DC load', done: true },
          { id: 'chk-hw-3b', text: 'Verify actuator safe-state latency < 5ms', done: true },
        ],
        createdAt: '2026-11-28T15:10:00.000Z',
      },
    },
  }
}
