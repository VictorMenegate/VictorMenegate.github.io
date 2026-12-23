/** A única imagem do app é a moeda, reduzida para webp. */
export default function Image({ alt, width, height }: { src: string; alt: string; width: number; height: number }) {
  return <img src="./moeda.webp" alt={alt} width={width} height={height} />
}
