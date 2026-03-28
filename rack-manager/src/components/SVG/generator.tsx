import { matchTemplate } from './matcher';
import { PatchPanelSVG } from './templates/patch-panel';
import { UbiquitiSVG } from './templates/ubiquiti';
import { RackmountPCSVG } from './templates/rackmount-pc';
import { UpsSVG } from './templates/ups';
import { FanUnitSVG } from './templates/fan-unit';
import { ShelfSVG } from './templates/shelf';
import { NetworkSwitchSVG } from './templates/network-switch';
import { FallbackSVG } from './templates/fallback';

const SVG_WIDTH = 400;
const U_HEIGHT = 44;

interface DeviceSVGProps {
  name: string;
  productName: string;
  uSize: number;
}

export function DeviceSVG({ name, productName, uSize }: DeviceSVGProps) {
  const width = SVG_WIDTH;
  const height = uSize * U_HEIGHT;
  const template = matchTemplate(productName);

  switch (template) {
    case 'patch-panel':
      return <PatchPanelSVG width={width} height={height} name={name} />;
    case 'ubiquiti':
      return <UbiquitiSVG width={width} height={height} name={name} productName={productName} />;
    case 'rackmount-pc':
    case 'server-2u':
      return <RackmountPCSVG width={width} height={height} name={name} productName={productName} />;
    case 'ups':
      return <UpsSVG width={width} height={height} name={name} />;
    case 'fan-unit':
      return <FanUnitSVG width={width} height={height} />;
    case 'shelf':
      return <ShelfSVG width={width} height={height} name={name} />;
    case 'network-switch':
      return <NetworkSwitchSVG width={width} height={height} name={name} />;
    default:
      return <FallbackSVG width={width} height={height} name={name} productName={productName} />;
  }
}
