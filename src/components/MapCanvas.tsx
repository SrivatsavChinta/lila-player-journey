import { useEffect, useRef, useState } from 'react'
import { Image, Layer, Stage } from 'react-konva'
import { MINIMAP_SIZE } from '../constants/maps'

interface MapCanvasProps {
  minimapPath: string
  children?: React.ReactNode
}

export default function MapCanvas({ minimapPath, children }: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [stageSize, setStageSize] = useState(MINIMAP_SIZE)

  useEffect(() => {
    const img = new window.Image()
    img.src = minimapPath
    img.onload = () => setImage(img)
  }, [minimapPath])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const updateSize = () => {
      const { width, height } = container.getBoundingClientRect()
      const scale = Math.min(width / MINIMAP_SIZE, height / MINIMAP_SIZE)
      setStageSize(Math.floor(MINIMAP_SIZE * scale))
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const scale = stageSize / MINIMAP_SIZE

  return (
    <div
      ref={containerRef}
      className="flex h-full w-full items-center justify-center"
    >
      <Stage width={stageSize} height={stageSize} scaleX={scale} scaleY={scale}>
        <Layer>
          {image && (
            <Image
              image={image}
              width={MINIMAP_SIZE}
              height={MINIMAP_SIZE}
            />
          )}
          {children}
        </Layer>
      </Stage>
    </div>
  )
}
