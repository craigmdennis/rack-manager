import type { ComponentType } from 'react';
import type { MountChoice } from '../../../types';
import { KVM_MOUNT_ID } from './kvm-mount-options';
import { AcInfinityCloudplateSVG } from './ac-infinity-cloudplate';
import { PatchPanelSVG } from './patch-panel';
import { UbiquitiSVG } from './ubiquiti';
import { RackmountPCSVG } from './rackmount-pc';
import { UpsSVG } from './ups';
import { FanUnitSVG } from './fan-unit';
import { ShelfSVG } from './shelf';
import { NetworkSwitchSVG } from './network-switch';
import { UbiquitiUdmSVG } from './ubiquiti-udm';
import { SilverstoneRM21SVG } from './silverstone-rm21';
import { SilverstoneRM44SVG } from './silverstone-rm44';
import { InterTech3USVG } from './intertech-3u';
import { KvmMountSVG } from './kvm-mount';

interface TemplateProps {
  width: number;
  height: number;
  name: string;
  productName: string;
  mount?: MountChoice;
}

/** Built-in templates. To add one: write the component, add a line here, and optionally a pattern in ../matcher.ts. */
export const BUILT_IN_TEMPLATES: Record<string, { label: string; Component: ComponentType<TemplateProps> }> = {
  'ac-infinity-cloudplate': { label: 'AC Infinity Cloudplate', Component: AcInfinityCloudplateSVG },
  'patch-panel': { label: 'Patch panel', Component: PatchPanelSVG },
  'ubiquiti-udm': { label: 'Ubiquiti UDM Pro', Component: UbiquitiUdmSVG },
  ubiquiti: { label: 'Ubiquiti switch', Component: UbiquitiSVG },
  'rackmount-pc': { label: 'Rackmount PC', Component: RackmountPCSVG },
  'silverstone-rm21': { label: 'SilverStone RM21', Component: SilverstoneRM21SVG },
  'silverstone-rm44': { label: 'SilverStone RM44', Component: SilverstoneRM44SVG },
  'intertech-3u': { label: 'Inter-Tech 3U', Component: InterTech3USVG },
  [KVM_MOUNT_ID]: { label: 'KVM mount 2U', Component: KvmMountSVG },
  ups: { label: 'UPS', Component: UpsSVG },
  'fan-unit': { label: 'Fan unit', Component: FanUnitSVG },
  shelf: { label: 'Shelf', Component: ShelfSVG },
  'network-switch': { label: 'Network switch', Component: NetworkSwitchSVG },
};
