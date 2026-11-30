export interface SearchBarProps {
  value?: string;
  placeholder?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  style?: object;
}

export declare function SearchBar(props: SearchBarProps): import('react').JSX.Element;
