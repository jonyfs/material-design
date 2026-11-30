export interface Crumb { label: string; onPress?: () => void; }
export interface BreadcrumbsProps {
  /** The last item is the current page and is not pressable. */
  items: Crumb[];
  /** Past this, the middle collapses into an expandable "…". */
  maxItems?: number;
  style?: object;
}
/** The current page's place in a deep hierarchy. */
export declare function Breadcrumbs(props: BreadcrumbsProps): import('react').JSX.Element;
