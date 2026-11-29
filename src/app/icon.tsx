import { ImageResponse } from 'next/og'
 
export const size = {
  width: 32,
  height: 32,
}
export const contentType = 'image/png'
 
// Semantic brand color tokens for OpenGraph image generator (hex equivalents of hsl(var(--primary)) and hsl(var(--brand-gold)))
const BRAND_PRIMARY = '#10b981';
const BRAND_GOLD = '#d8b65c';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '2px',
          padding: '2px',
          background: 'transparent',
          transform: 'rotate(-12deg)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ width: '13px', height: '13px', background: BRAND_PRIMARY, borderRadius: '3px' }} />
        <div style={{ width: '13px', height: '13px', background: BRAND_GOLD, borderRadius: '3px' }} />
        <div style={{ width: '13px', height: '13px', background: BRAND_GOLD, borderRadius: '3px' }} />
        <div style={{ width: '13px', height: '13px', background: BRAND_PRIMARY, borderRadius: '3px' }} />
      </div>
    ),
    {
      ...size,
    }
  )
}
