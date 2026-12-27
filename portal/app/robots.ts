import type { MetadataRoute } from 'next'

// Everything private already sits behind the log in, so nothing needs blocking here.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' } }
}
