import { matchTemplate } from './matcher';
import { AcInfinityCloudplateSVG } from './templates/ac-infinity-cloudplate';
import { PatchPanelSVG } from './templates/patch-panel';
import { UbiquitiSVG } from './templates/ubiquiti';
import { RackmountPCSVG } from './templates/rackmount-pc';
import { UpsSVG } from './templates/ups';
import { FanUnitSVG } from './templates/fan-unit';
import { ShelfSVG } from './templates/shelf';
import { NetworkSwitchSVG } from './templates/network-switch';
import { UbiquitiUdmSVG } from './templates/ubiquiti-udm';
import { SilverstoneRM21SVG } from './templates/silverstone-rm21';
import { SilverstoneRM44SVG } from './templates/silverstone-rm44';
import { InterTech3USVG } from './templates/intertech-3u';
import { FallbackSVG } from './templates/fallback';
import { SVG_W, contentHeight } from '../Rack/rack-constants';

interface DeviceSVGProps {
  name: string;
  productName: string;
  uSize: number;
}

export function DeviceSVG({ name, productName, uSize }: DeviceSVGProps) {
  const width = SVG_W;
  const height = contentHeight(uSize);
  const template = matchTemplate(productName);

  switch (template) {
    case 'ac-infinity-cloudplate':
      return <AcInfinityCloudplateSVG width={width} height={height} name={name} />;
    case 'patch-panel':
      return <PatchPanelSVG width={width} height={height} name={name} />;
    case 'ubiquiti-udm':
      return <UbiquitiUdmSVG width={width} height={height} name={name} />;
    case 'ubiquiti':
      return <UbiquitiSVG width={width} height={height} name={name} productName={productName} />;
    case 'rackmount-pc':
    case 'server-2u':
      return <RackmountPCSVG width={width} height={height} name={name} productName={productName} />;
    case 'silverstone-rm21':
      return <SilverstoneRM21SVG width={width} height={height} name={name} />;
    case 'silverstone-rm44':
      return <SilverstoneRM44SVG width={width} height={height} name={name} />;
    case 'intertech-3u':
      return <InterTech3USVG width={width} height={height} name={name} />;
    case 'ups':
      return <UpsSVG width={width} height={height} name={name} />;
    case 'fan-unit':
      return <FanUnitSVG width={width} height={height} name={name} />;
    case 'shelf':
      return <ShelfSVG width={width} height={height} name={name} />;
    case 'network-switch':
      return <NetworkSwitchSVG width={width} height={height} name={name} />;
    default:
      return <FallbackSVG width={width} height={height} name={name} productName={productName} />;
  }
}
