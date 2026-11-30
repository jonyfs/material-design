export interface AccordionItem { key: string; title: string; supporting?: string; content: React.ReactNode; disabled?: boolean; }
export interface AccordionProps {
  items: AccordionItem[];
  multiple?: boolean;
  /** Controlled open keys. */
  open?: string[];
  defaultOpen?: string[];
  onChange?: (open: string[]) => void;
  variant?: 'divided' | 'separated';
  style?: object;
}
/** Independent sections that expand in place. */
export declare function Accordion(props: AccordionProps): import('react').JSX.Element;
