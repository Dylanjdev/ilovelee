import { useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import roadTripMarkdown from '../content/appalachian-mountain-road-trip.md?raw'
import familyVacationsMarkdown from '../content/family-vacations-in-virginia.md?raw'
import mountainCampingMarkdown from '../content/mountain-camping-virginia.md?raw'
import motorcycleTripsMarkdown from '../content/virginia-motorcycle-trips.md?raw'
import berthaSybertMarkdown from '../content/haunting-bertha-sybert-lee-county-va.md?raw'
import battleOfJonesvilleMarkdown from '../content/battle-of-jonesville-civil-war.md?raw'
import bananaBankRobberyMarkdown from '../content/great-banana-bank-robbery-st-charles-virginia.md?raw'
import comeGetLostMarkdown from '../content/come-get-lost-lee-county-virginia.md?raw'
import cumberlandGapNationalParkImage from '../assets/CumberlandGapNationalPark.jpeg'
import leeTheatreImage from '../assets/LeeTheatre.jpeg'
import mountainViewImage from '../assets/Mountainview3.jpeg'
import whiteRocksInEwingImage from '../assets/WhiterocksInEwing.jpeg'
import courthouseImage from '../assets/courthouse.jpeg'
import swingingBridgeImage from '../assets/swingingbridge.jpeg'
import whiteRocksHikeImage from '../assets/whiterockshike.jpeg'
import wildernessRoadSignImage from '../assets/wildernessroadsign.jpeg'
import './ArticlePage.css'

const articleMarkdownBySlug = {
  'come-get-lost-lee-county-virginia': comeGetLostMarkdown,
  'great-banana-bank-robbery-st-charles-virginia': bananaBankRobberyMarkdown,
  'battle-of-jonesville-civil-war': battleOfJonesvilleMarkdown,
  'appalachian-mountain-road-trip': roadTripMarkdown,
  'family-vacations-in-virginia': familyVacationsMarkdown,
  'mountain-camping-virginia': mountainCampingMarkdown,
  'virginia-motorcycle-trips': motorcycleTripsMarkdown,
  'haunting-bertha-sybert-lee-county-va': berthaSybertMarkdown,
}

const articleImageBySource = {
  'CumberlandGapNationalPark.jpeg': cumberlandGapNationalParkImage,
  'LeeTheatre.jpeg': leeTheatreImage,
  'Mountainview3.jpeg': mountainViewImage,
  'WhiterocksInEwing.jpeg': whiteRocksInEwingImage,
  'courthouse.jpeg': courthouseImage,
  'swingingbridge.jpeg': swingingBridgeImage,
  'whiterockshike.jpeg': whiteRocksHikeImage,
  'wildernessroadsign.jpeg': wildernessRoadSignImage,
}

const getArticleBody = (article) => articleMarkdownBySlug[article.slug]
  .replace(/^# .+\n+/, '')
  .replace(/^!\[[^\]]*\]\([^\n]+\)\n+/, '')

const slugify = (value) => String(value)
  .toLowerCase()
  .replace(/[’']/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/(^-|-$)/g, '')

const textFromChildren = (children) => (
  Array.isArray(children) ? children.join('') : children
)

const formatDate = (value) => new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(`${value}T12:00:00Z`))

function ArticlePage({ article }) {
  const articleBody = getArticleBody(article)

  useEffect(() => {
    const anchor = decodeURIComponent(window.location.hash.slice(1))
    if (!anchor) return undefined

    const timeout = window.setTimeout(() => {
      document.getElementById(anchor)?.scrollIntoView()
    }, 0)

    return () => window.clearTimeout(timeout)
  }, [])

  return (
    <article className="story-page">
      <header className="story-masthead">
        <img
          className="story-masthead-image"
          src={article.heroImage}
          alt={article.heroAlt}
          width="1440"
          height="810"
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
        <div className="story-masthead-shade" />
        <div className="story-masthead-content">
          <nav className="story-breadcrumbs" aria-label="Breadcrumb">
            <a href="/">Home</a><span aria-hidden="true">/</span>
            <a href="/articles/">Travel Stories</a><span aria-hidden="true">/</span>
            <span aria-current="page">{article.shortTitle}</span>
          </nav>
          <p className="story-kicker">{article.kicker}</p>
          <h1>{article.title}</h1>
          <p className="story-deck">{article.excerpt}</p>
          <p className="story-byline">By {article.author} · <time dateTime={article.datePublished}>{formatDate(article.datePublished)}</time></p>
        </div>
      </header>

      <p className="story-photo-note">
        {article.photoCredit ? (
          <>
            Photo: {article.photoCredit.creator}, {article.photoCredit.year}. Licensed under{' '}
            <a href={article.photoCredit.licenseUrl} target="_blank" rel="noopener noreferrer">
              {article.photoCredit.license}
            </a>. Via {article.photoCredit.source}.
          </>
        ) : article.photoNote}
      </p>

      <div className="story-body">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h2: ({ children }) => <h2 id={slugify(textFromChildren(children))}>{children}</h2>,
            h3: ({ children }) => <h3 id={slugify(textFromChildren(children))}>{children}</h3>,
            a: ({ href, children }) => {
              const isExternal = href?.startsWith('http') && !href.startsWith('https://discoverleeva.com')
              return <a href={href} {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>
            },
            img: ({ src, alt }) => (
              <img
                src={src === 'Dickison.webp' ? article.heroImage : (articleImageBySource[src] ?? src)}
                alt={alt || ''}
                loading="lazy"
                decoding="async"
              />
            ),
          }}
        >
          {articleBody}
        </ReactMarkdown>
      </div>
    </article>
  )
}

export default ArticlePage
