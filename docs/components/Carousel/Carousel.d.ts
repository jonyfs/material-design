export interface CarouselItem { key?: string; media?: React.ReactNode; label?: string; supporting?: string; }

export interface CarouselProps {
  items?: CarouselItem[];
  variant?: 'multi-browse' | 'hero' | 'uncontained';
  onSelect?: (item: CarouselItem, index: number) => void;
  label?: string;
  style?: object;
}

export declare function Carousel(props: CarouselProps): JSX.Element;

export declare const CenteredHeroCarousel: React.FC<CarouselProps>;

export declare const UncontainedCarousel: React.FC<CarouselProps>;
