declare module '*.ttf' {
  const source: number;
  export default source;
}

declare module '*.png' {
  import type { ImageSourcePropType } from 'react-native';

  const source: ImageSourcePropType;
  export default source;
}

declare module '*.mp3' {
  const url: string;
  export default url;
}
