import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Layout from './components/Layout'
import Home from './components/Home'
import { articleByPath } from './articles'
import { pageMetadata } from './pageMetadata'
import { businessSlugFromPath } from './lib/businessDirectory'
import {
  eventCanonicalUrl,
  eventIdFromPath,
  eventPageMetadata,
  readEmbeddedEvent,
} from './lib/eventDirectory'
import {
  serializeEventStructuredData,
  serializeStructuredData,
  STRUCTURED_DATA_SCRIPT_ID,
} from './structuredData'
import directorySocialImage from './assets/Discover Lee Business Directory.webp'
import calendarSocialImage from './assets/Lee County Events Calendar.webp'
import tripPlannerSocialImage from './assets/Plan Your Lee County Getaway.webp'
import './components/EventDetailPage.css'
import './components/SectionPage.css'

const PageRoutes = lazy(() => import('./PageRoutes.jsx'))

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '')
const socialImageByPath = {
  '/calendar': new URL(calendarSocialImage, 'https://discoverleeva.com').href,
  '/directory': new URL(directorySocialImage, 'https://discoverleeva.com').href,
  '/trip-planner': new URL(tripPlannerSocialImage, 'https://discoverleeva.com').href,
}
const legacyRouteRedirects = {
  '/dine-shop': '/directory',
  '/dineandshop': '/directory',
  '/articles/lee-county-boo-hag-legend': '/articles/haunting-bertha-sybert-lee-county-va',
}
const routeFallbacks = {
  '/visitor-info': {
    label: 'Plan Your Visit',
    title: 'Lee County, VA Visitor Information',
    description: 'Maps, directions, local highlights, and practical answers for planning a visit to Lee County, Virginia.',
  },
  '/trip-planner': {
    label: 'Interactive Trip Planner',
    title: 'Plan Your Lee County Trip',
    description: 'Build a personalized itinerary from your dates, interests, the local events calendar, and approved business directory listings.',
  },
  '/guide-to-lee-county-virginia': {
    label: 'Lee County Travel Guide',
    title: 'The Ultimate Guide to Lee County, Virginia',
    description: 'Things to do, Appalachian history, hiking, scenic views, and practical trip-planning advice.',
  },
  '/articles': {
    label: 'Discover Lee Journal',
    title: 'Travel Stories & Trip Ideas',
    description: 'Practical guides for scenic drives, outdoor adventures, and planning time in Lee County and the Cumberland Gap region.',
  },
  '/articles/appalachian-mountain-road-trip': {
    label: 'Road Trip Guide',
    title: 'Appalachian Mountain Road Trip',
    description: 'Routes, realistic drive times, and a four-day Cumberland Gap and Lee County itinerary.',
  },
  '/community-assistance-lee-county-va': {
    label: 'Food, Housing, Bills & Family Services',
    title: 'Lee County, VA Community Assistance Directory',
    description: 'Local resources for food, housing, bills, healthcare, public benefits, safety, and family support.',
  },
  '/calendar': {
    label: 'Lee County Events',
    title: 'Calendar',
    description: 'Upcoming events, festivals, live performances, and community happenings across Lee County.',
  },
  '/artisans': {
    label: 'Wilderness Road Artisan Trail',
    title: 'Artisans',
    description: 'Meet makers, craftspeople, and creative businesses rooted in Appalachian tradition.',
  },
  '/heritage': {
    label: 'Lee County History',
    title: 'Heritage',
    description: 'Discover the rich heritage of Lee County, where history, natural beauty, and Appalachian culture come together in the far southwest corner of Virginia.',
  },
  '/map': {
    label: 'County Map',
    title: 'Map',
    description: 'Navigate Lee County, towns, parks, attractions, and scenic stops with a county-wide map view.',
  },
  '/directory': {
    label: 'Restaurants, Shops & Local Services',
    title: 'Lee County Business Directory',
    description: 'Browse approved Lee County restaurants, cafes, shops, lodging, and local services.',
  },
  '/lodging': {
    label: 'Places to Stay',
    title: 'Lodging',
    description: 'Browse places to stay, from cozy rentals to convenient overnight options.',
  },
  '/outdoors': {
    label: 'Outdoor Recreation',
    title: 'Outdoors',
    description: 'Plan your time on trails, overlooks, ATV routes, and recreation areas.',
  },
  '/towns': {
    label: 'Lee County Communities',
    title: 'Towns',
    description: 'Get to know the communities that shape the character and hospitality of Lee County.',
  },
  '/weddings': {
    label: 'Wedding Venues',
    title: 'Weddings',
    description: 'Explore venues and local services for mountain weddings and celebrations.',
  },
}

function RouteFallback({ pathname }) {
  const article = articleByPath(pathname)
  const eventId = eventIdFromPath(pathname)
  const route = routeFallbacks[pathname] ?? (article ? {
    label: article.kicker,
    title: article.shortTitle,
    description: article.excerpt,
  } : eventId ? {
    label: 'Lee County Events',
    title: 'Loading Event Details',
    description: 'Loading the event schedule, location, description, and organizer website.',
  } : businessSlugFromPath(pathname) ? {
    label: 'Lee County Business Directory',
    title: 'Loading Business Listing',
    description: 'Loading address, contact information, directions, and other listing details.',
  } : {
    label: 'I Love Lee',
    title: 'Page Not Found',
    description: 'Return home to keep exploring Lee County.',
  })

  return (
    <div className="section-page" aria-busy="true">
      <div className="section-shell">
        <div className="section-page-header">
          <p className="section-label">{route.label}</p>
          <h1>{route.title}</h1>
          <p>{route.description}</p>
        </div>
        <div className="route-loading" role="status">
          <span className="visually-hidden">Loading page content…</span>
        </div>
      </div>
    </div>
  )
}

function normalizePath(path) {
  if (!path || path === '/') {
    return '/'
  }

  return path.replace(/\/+$/, '') || '/'
}

function getBrowserPath() {
  const pathname = window.location.pathname
  const withoutBase = basePath && pathname.startsWith(basePath)
    ? pathname.slice(basePath.length)
    : pathname

  return normalizePath(withoutBase)
}

function resolvePath(path) {
  return legacyRouteRedirects[path] ?? path
}

function getCurrentPath() {
  return resolvePath(getBrowserPath())
}

function toHref(path) {
  const normalizedPath = normalizePath(path)

  return `${basePath}${normalizedPath === '/' ? '/' : `${normalizedPath}/`}`
}

function App() {
  const [pathname, setPathname] = useState(getCurrentPath)
  const hasNavigated = useRef(false)

  const navigate = (path) => {
    const normalizedPath = normalizePath(path)

    if (normalizedPath === pathname) return
    window.history.pushState({}, '', toHref(normalizedPath))
    setPathname(normalizedPath)
  }

  useEffect(() => {
    const syncPath = () => {
      const browserPath = getBrowserPath()
      const resolvedPath = resolvePath(browserPath)

      if (resolvedPath !== browserPath) {
        window.history.replaceState(
          {},
          '',
          `${toHref(resolvedPath)}${window.location.search}${window.location.hash}`,
        )
      }

      setPathname(resolvedPath)
    }

    syncPath()

    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  useEffect(() => {
    const eventId = eventIdFromPath(pathname)
    const embeddedEvent = readEmbeddedEvent(eventId)
    const canonicalPath = pathname === '/' ? '/' : `${pathname}/`
    const canonicalUrl = embeddedEvent
      ? eventCanonicalUrl(embeddedEvent)
      : new URL(canonicalPath, 'https://discoverleeva.com').href
    const isBusinessDetail = Boolean(businessSlugFromPath(pathname))
    const pageMetadataForPath = pageMetadata[pathname]
    const article = articleByPath(pathname)
    const socialImage = socialImageByPath[pathname]
    const metadata = pageMetadataForPath ? {
      ...pageMetadataForPath,
      ...(article ? { imageUrl: new URL(article.heroImage, 'https://discoverleeva.com').href } : {}),
      ...(socialImage ? { imageUrl: socialImage } : {}),
    } : (embeddedEvent
      ? eventPageMetadata(embeddedEvent)
      : isBusinessDetail ? {
      title: 'Lee County, VA Business | I Love Lee Directory',
      description: 'Find address, contact information, directions, and more for this Lee County, Virginia business.',
    } : {
      title: 'Page Not Found | I Love Lee',
      description: 'Return home to keep exploring Lee County, Virginia.',
    })
    const socialImageType = metadata.imageType
      ?? (/\.jpe?g(?:$|\?)/i.test(metadata.imageUrl ?? '') ? 'image/jpeg' : 'image/webp')

    document.title = metadata.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', metadata.description)
    document.querySelector('meta[name="robots"]')?.setAttribute(
      'content',
      pathname === '/' || pageMetadata[pathname] || isBusinessDetail || embeddedEvent
        ? 'index, follow'
        : 'noindex, follow',
    )
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonicalUrl)
    document.querySelector('meta[property="og:type"]')?.setAttribute('content', metadata.ogType ?? 'website')
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonicalUrl)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', metadata.ogTitle ?? metadata.title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', metadata.ogDescription ?? metadata.description)
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', metadata.imageUrl ?? 'https://discoverleeva.com/ilovelee.webp')
    document.querySelector('meta[property="og:image:type"]')?.setAttribute('content', socialImageType)
    document.querySelector('meta[property="og:image:alt"]')?.setAttribute('content', metadata.imageAlt ?? 'I Love Lee, Virginia')
    document.querySelector('meta[property="og:image:width"]')?.setAttribute('content', metadata.imageWidth ?? '1625')
    document.querySelector('meta[property="og:image:height"]')?.setAttribute('content', metadata.imageHeight ?? '968')
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', metadata.ogTitle ?? metadata.title)
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', metadata.ogDescription ?? metadata.description)
    document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', metadata.imageUrl ?? 'https://discoverleeva.com/ilovelee.webp')
    document.querySelector('meta[name="twitter:image:alt"]')?.setAttribute('content', metadata.imageAlt ?? 'I Love Lee, Virginia')

    let structuredDataScript = document.getElementById(STRUCTURED_DATA_SCRIPT_ID)
    if (!structuredDataScript) {
      structuredDataScript = document.createElement('script')
      structuredDataScript.id = STRUCTURED_DATA_SCRIPT_ID
      structuredDataScript.type = 'application/ld+json'
      document.head.appendChild(structuredDataScript)
    }
    structuredDataScript.textContent = embeddedEvent
      ? serializeEventStructuredData(embeddedEvent)
      : serializeStructuredData(pathname, metadata)

    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }

    if (hasNavigated.current) {
      document.getElementById('main-content')?.focus({ preventScroll: true })
    } else {
      hasNavigated.current = true
    }
  }, [pathname])

  useEffect(() => {
    const mainContent = document.getElementById('main-content')
    const revealSelector = '.reveal, .feature-card, .heritage-section'

    if (!mainContent) return undefined

    const getAnimatedElements = (node) => {
      if (!(node instanceof Element)) return []

      return [
        ...(node.matches(revealSelector) ? [node] : []),
        ...node.querySelectorAll(revealSelector),
      ]
    }

    if (!('IntersectionObserver' in window)) {
      const showElements = (node) => {
        getAnimatedElements(node).forEach((element) => element.classList.add('is-visible'))
      }

      showElements(mainContent)
      const mutationObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => mutation.addedNodes.forEach(showElements))
      })
      mutationObserver.observe(mainContent, { childList: true, subtree: true })

      return () => mutationObserver.disconnect()
    }

    let revealIndex = 0
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    )

    const observeElements = (node) => {
      getAnimatedElements(node).forEach((element) => {
        element.style.setProperty('--reveal-delay', `${Math.min(revealIndex % 8, 7) * 70}ms`)
        revealIndex += 1
        observer.observe(element)
      })
    }

    observeElements(mainContent)
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach(observeElements))
    })
    mutationObserver.observe(mainContent, { childList: true, subtree: true })

    return () => {
      mutationObserver.disconnect()
      observer.disconnect()
    }
  }, [pathname])

  return (
    <Layout currentPath={pathname} navigate={navigate} toHref={toHref}>
      {pathname === '/' ? (
        <Home />
      ) : (
        <Suspense fallback={<RouteFallback pathname={pathname} />}>
          <PageRoutes pathname={pathname} />
        </Suspense>
      )}
    </Layout>
  )
}

export default App
