/** `accessibilityLabel` names a selectable item that draws no `label` or `supporting` text; without it such a button
 *  has no name. When set, it replaces the drawn text as the name. */
export interface CarouselItem { key?: string; media?: React.ReactNode; label?: string; supporting?: string; accessibilityLabel?: string; }

export interface CarouselProps {
  items?: CarouselItem[];
  variant?: 'multi-browse' | 'hero' | 'uncontained';
  /** Multi-browse only: `keylines` (default) sizes items large, medium and small; `fixed` gives every item one width. */
  layout?: 'fixed' | 'keylines';
  onSelect?: (item: CarouselItem, index: number) => void;
  label?: string;
  style?: object;
}

export declare function Carousel(props: CarouselProps): import('react').JSX.Element;

export declare const CenteredHeroCarousel: React.FC<CarouselProps>;

export declare const UncontainedCarousel: React.FC<CarouselProps>;
