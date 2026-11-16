import { getTapePatternStyle } from '../utils/tapePatterns'

export default function TapeElement({ el }) {
  return (
    <div
      style={getTapePatternStyle(el)}
      className="washi-tape-serrated w-full h-full"
    />
  )
}
