import type { Diagram } from '../../types';
import { geLogiqConsole } from './geLogiqConsole';
import { geLogiqMonitor } from './geLogiqMonitor';
import { geLogiqTouchPanel } from './geLogiqTouchPanel';
import { affinitiSystem } from './affinitiSystem';
import { affinitiPanel } from './affinitiPanel';
import { affinitiControls } from './affinitiControls';
import { affinitiTouchScreen } from './affinitiTouchScreen';
import { affinitiDisplay } from './affinitiDisplay';

/** Console views, grouped by machine and ordered the way they are learned:
 *  the panel your hands live on first, then the screens it drives. */
export const machines: Diagram[] = [
  geLogiqConsole,
  geLogiqTouchPanel,
  geLogiqMonitor,
  affinitiPanel,
  affinitiControls,
  affinitiTouchScreen,
  affinitiDisplay,
  affinitiSystem,
];
