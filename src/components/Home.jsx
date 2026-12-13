import { useEffect, useRef, useState } from 'react'
import {
	PUBLIC_EVENT_COLUMNS,
	eventDescriptionContent,
	eventPath,
	formatEventSchedule,
	selectHomepageFeaturedEvent,
} from '../lib/eventDirectory'
import {
	businessCategoryLabel,
	businessPath,
	selectHomepageFeaturedBusiness,
} from '../lib/businessDirectory'
import leecobridge from '../assets/leecobridge.webp'
import whiterock from '../assets/whiterock-card.webp'
import sandcaves from '../assets/sandcave-card.webp'
import stoneface from '../assets/stoneface-card.webp'
import ceaderhill from '../assets/ceaderhill-card.webp'
import leeTheatre from '../assets/leetheatre-card.webp'
import stone from '../assets/stone-card.webp'
import cgap from '../assets/cgap-card.webp'
import keeokee from '../assets/keeokee-card.webp'
import coal from '../assets/coal-card.webp'
import justoff from '../assets/justoff.webp'
import wilder from '../assets/wilder.webp'
import ilovelee from '../assets/ilovelee.webp'
import leeco1 from '../assets/leeco1.webp'
import leeco2 from '../assets/leeco2.webp'
import leeco3 from '../assets/leeco3.webp'
import leeco4 from '../assets/leeco4.webp'
import leeco5 from '../assets/leeco5.webp'
import leeco6 from '../assets/leeco6.webp'
import visitorGuidePdf from '../assets/Lee County Virginia.pdf'
import './Home.css'

const destinations = [
	{
		name: 'White Rocks Overlook',
		location: 'Rose Hill, Lee County',
		file: 'whiterock.webp',
		image: whiterock,
		imageAlt: 'White Rocks Overlook above Powell Valley in Lee County, Virginia',
		link: 'https://share.google/8QLWpznBGsCLVRV2G',
		detail: 'Three miles of absolute splendor, one of the most photographed spots in Lee County and a beacon for locals. Worth the drive any time of year. Want to stand on top? The trail begins at Thomas Walker Civic Park.',
	},
	{
		name: 'Sand Caves',
		location: 'Ewing, Lee County',
		file: 'sandcavvee.webp',
		image: sandcaves,
		imageAlt: 'Sand Cave rock shelter in Cumberland Gap National Historical Park',
		link: 'https://gohikevirginia.com/sand-cave-hike/',
		detail: 'A unique natural feature and popular family stop.',
	},
	{
		name: 'Stone Face Rock',
		location: 'Pennington Gap, Lee County',
		image: stoneface,
		imageAlt: 'Stone Face Rock near Pennington Gap in Lee County, Virginia',
		link: 'https://share.google/FEZySf93tEm87VOsd',
		detail: 'A signature landmark known for dramatic scenery.',
	},
	{
		name: 'Cedar Hill Country Club',
		location: 'Jonesville, Lee County',
		file: 'ceaderhill.webp',
		image: ceaderhill,
		imageAlt: 'Cedar Hill Country Club in Jonesville, Virginia',
		link: 'https://share.google/F6e7uqD0OEB5MpAi8',
		detail: 'Relaxed recreation with mountain surroundings.',
	},
	{
		name: 'Stone Mountain ATV Trail',
		file: 'spearheadtrailsstpaul.jpg',
		image: stone,
		imageAlt: 'Stone Mountain ATV Trail terrain in Lee County, Virginia',
		link: 'https://www.spearheadtrails.com/pages/stone-mountain',
		detail: 'Adventure routes and multi-day riding opportunities.',
	},
	{
		name: 'Cumberland Gap National Park',
		image: cgap,
		imageAlt: 'Cumberland Gap National Historical Park mountain landscape',
		link: 'https://www.nps.gov/cuga/index.htm',
		detail: 'Regional heritage and iconic mountain passages.',
	},
	{
		name: 'Lake Keokee Loop',
		location: 'Keokee, Lee County',
		image: keeokee,
		imageAlt: 'Lake Keokee surrounded by forest in Lee County, Virginia',
		link: 'https://dwr.virginia.gov/waterbody/lake-keokee/#overview',
		detail: 'Circle a 92-acre mountain lake on a 3.7-mile loop used for hiking, fishing, picnics, and wildlife watching. The area includes a paved launch ramp and fishing for largemouth bass, bluegill, redear sunfish, and channel catfish.',
	},
	{
		name: 'Lee Theatre',
		location: 'Pennington Gap, Lee County',
		image: leeTheatre,
		imageAlt: 'Historic Lee Theatre in downtown Pennington Gap, Virginia',
		link: 'https://www.leetheatre.org/',
		detail: 'Community entertainment in a historic downtown setting.',
	},
	{
		name: 'Lee County Coal Heritage Memorial',
		location: 'Lee County, Virginia',
		image: coal,
		imageAlt: 'Lee County Coal Heritage Memorial in Virginia',
		imageFit: 'contain',
		link: 'https://share.google/4RzK5GOlDctjm3K2Z',
		detail: 'A simple, meaningful memorial honoring Lee County coal heritage and the hardworking men, women, and children whose labor shaped Central Appalachia. It also remembers those who were lost while providing for their families.',
	},
]

const initialDestinationCount = 6

const homepageBusinessColumns = [
	'id',
	'name',
	'category',
	'description',
	'address',
	'logo_path',
	'is_featured',
	'status',
	'updated_at',
].join(',')

const partnerLogos = [
	{ image: leeco1, alt: 'Lee County, Virginia', width: 190, height: 190 },
	{ image: leeco2, alt: 'Pro-Art Association', width: 139, height: 80, href: 'https://www.proartva.org/' },
	{ image: leeco3, alt: 'Virginia is for Lovers', width: 112, height: 80, href: 'https://www.virginia.org/' },
	{ image: leeco4, alt: 'The Crooked Road', width: 98, height: 87, href: 'https://thecrookedroadva.com/' },
	{ image: leeco5, alt: 'Heart of Appalachia', width: 88, height: 87, href: 'https://heartofappalachia.com/' },
	{ image: leeco6, alt: 'Virginia Commission for the Arts', width: 98, height: 80, href: 'https://vca.virginia.gov/' },
]

function DestinationImage({ image, imageAlt, contain = false }) {
	const imageRef = useRef(null)

	useEffect(() => {
		const element = imageRef.current
		if (!element) return undefined

		const loadImage = () => {
			if (!element.getAttribute('src')) element.src = image
		}

		if (!('IntersectionObserver' in window)) {
			loadImage()
			return undefined
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					loadImage()
					observer.disconnect()
				}
			},
			{ rootMargin: '500px 0px' },
		)

		observer.observe(element)
		return () => observer.disconnect()
	}, [image])

	return (
		<img
			ref={imageRef}
			className={`dest-image${contain ? ' dest-image-contain' : ''}`}
			alt={imageAlt}
			width="640"
			height="400"
			loading="lazy"
			decoding="async"
			fetchPriority="low"
		/>
	)
}

function Home() {
	const [showMoreDestinations, setShowMoreDestinations] = useState(false)
	const [featuredEvent, setFeaturedEvent] = useState(null)
	const [featuredBusiness, setFeaturedBusiness] = useState(null)
	const visibleDestinations = showMoreDestinations
		? destinations
		: destinations.slice(0, initialDestinationCount)
	const featuredDescription = featuredEvent
		? eventDescriptionContent(featuredEvent.description).text
		: ''
	const featuredDescriptionExcerpt = featuredDescription.length > 190
		? `${featuredDescription.slice(0, 187).trimEnd()}…`
		: featuredDescription
	const featuredBusinessDescription = featuredBusiness?.description ?? ''
	const featuredBusinessDescriptionExcerpt = featuredBusinessDescription.length > 190
		? `${featuredBusinessDescription.slice(0, 187).trimEnd()}…`
		: featuredBusinessDescription

	useEffect(() => {
		let active = true
		const now = new Date()

		const loadFeaturedEvent = async () => {
			const { supabase } = await import('../lib/supabase')
			if (!active || !supabase) return

			const [eventResult, businessResult] = await Promise.all([
				supabase
					.from('events')
					.select(PUBLIC_EVENT_COLUMNS)
					.eq('status', 'approved')
					.eq('is_published', true)
					.eq('is_featured', true)
						.order('start_at', { ascending: true }),
				supabase
					.from('businesses')
					.select(homepageBusinessColumns)
					.eq('status', 'approved')
					.order('name', { ascending: true }),
			])

			if (!active) return

			if (!eventResult.error) {
				setFeaturedEvent(selectHomepageFeaturedEvent(eventResult.data, now))
			}

			if (!businessResult.error) {
				const business = selectHomepageFeaturedBusiness(businessResult.data)

				setFeaturedBusiness(business ? {
					...business,
					logo_url: business.logo_path
						? supabase.storage.from('business-logos').getPublicUrl(business.logo_path).data.publicUrl
						: null,
				} : null)
			}
		}

		loadFeaturedEvent()

		return () => {
			active = false
		}
	}, [])

	return (
		<div className="home-page">
			<section className="hero-band">
				<div className="section-shell hero-layout">
					<div className="hero-content">
						<p className="hero-label">I Love Lee · Official Tourism Guide</p>
						<h1>Explore Lee County, Virginia</h1>
						<p className="hero-tagline">
							Your Mountain Basecamp for Scenic Roads, Outdoor Adventure, and Local Stories
						</p>
						<p>
							Set in the far southwest corner of the Commonwealth, Lee County, VA is
							where Appalachian landscapes and community tradition come together.
						</p>
						<div className="hero-cta">
							<a href="#destinations">Browse Places</a>
							<a href="/trip-planner/">Build My Trip</a>
						</div>
					</div>

					<div className="hero-visual">
						<img
							src={leecobridge}
							alt="Scenic bridge in Lee County, Virginia"
							width="500"
							height="335"
							decoding="sync"
							fetchPriority="high"
							loading="eager"
						/>
						<div className="hero-card">
							<p>Trip notes</p>
							<strong>Far southwest Virginia</strong>
							<span>Overlooks, trails, heritage, and mountain-town stops.</span>
						</div>
						<div className="hero-stats" aria-label="Lee County trip highlights">
							<span>Scenic overlooks</span>
							<span>Outdoor routes</span>
							<span>Small-town stops</span>
						</div>
					</div>
				</div>
			</section>

			{(featuredEvent || featuredBusiness) && (
				<section className="featured-event-banner" aria-label="Featured Lee County event and business">
					<div className={`section-shell featured-home-promotions${featuredEvent && featuredBusiness ? ' has-two' : ''}`}>
						{featuredEvent && (
							<article className="featured-event-inner">
								<div className="featured-event-label">
									<span>Featured event</span>
									<strong>{featuredEvent.category}</strong>
								</div>
								<div className="featured-event-copy">
									<h2 id="featured-event-title">{featuredEvent.title}</h2>
									<p className="featured-event-schedule">{formatEventSchedule(featuredEvent)}</p>
									{featuredEvent.location_name && <p>{featuredEvent.location_name}</p>}
									{featuredDescriptionExcerpt && <p>{featuredDescriptionExcerpt}</p>}
								</div>
								<div className="featured-event-actions">
									<a href={`${eventPath(featuredEvent)}/`}>View event</a>
									<a href="/calendar/">All events</a>
								</div>
							</article>
						)}

						{featuredBusiness && (
							<article className="featured-event-inner featured-business-inner">
								<div className="featured-event-label featured-business-label">
									<span>Featured business</span>
									{featuredBusiness.logo_url ? (
										<img
											src={featuredBusiness.logo_url}
											alt={`${featuredBusiness.name} logo`}
											width="180"
											height="74"
											loading="lazy"
											decoding="async"
										/>
									) : (
										<strong>{businessCategoryLabel(featuredBusiness.category)}</strong>
									)}
								</div>
								<div className="featured-event-copy">
									<h2>{featuredBusiness.name}</h2>
									<p className="featured-event-schedule">{businessCategoryLabel(featuredBusiness.category)}</p>
									<p>{featuredBusiness.address}</p>
									{featuredBusinessDescriptionExcerpt && <p>{featuredBusinessDescriptionExcerpt}</p>}
								</div>
								<div className="featured-event-actions">
									<a href={`${businessPath(featuredBusiness)}/`}>View business</a>
									<a href="/directory/">All businesses</a>
								</div>
							</article>
						)}
					</div>
				</section>
			)}

			<section className="quick-strip reveal" aria-label="Key highlights">
				<p><span>01</span> White Rocks</p>
				<p><span>02</span> Wilderness Road State Park</p>
				<p><span>03</span> Stone Mountain ATV Trail</p>
				<p><span>04</span> Cumberland Gap Region</p>
			</section>

			<section id="destinations" className="destinations-section reveal section-shell">
				<div className="destinations-header">
					<div className="section-heading">
						<h2>Things to Do in Lee County, VA</h2>
						<p>
							Build a day around overlooks, trails, historic landmarks, live
							performances, and easygoing stops tucked into the mountains.
						</p>
					</div>
				</div>

				<div className="destination-list">
					{visibleDestinations.map((destination, i) => (
						(() => {
							const isNewCard = showMoreDestinations && i >= initialDestinationCount

							return (
								<div
									key={destination.name}
									className={`dest-wrap reveal${isNewCard ? ' dest-new-card' : ''}`}
									style={{ animationDelay: `${i * 0.06}s` }}
								>
									<div className="dest-overlay">
										<div className="dest-label-strip">
											<span className="dest-region">Lee County, VA</span>
											<h3>{destination.name}</h3>
										</div>
										<DestinationImage
											image={destination.image ?? ilovelee}
											imageAlt={destination.imageAlt ?? `${destination.name} in Lee County, Virginia`}
											contain={destination.imageFit === 'contain'}
										/>
										<div className="dest-dots" aria-hidden="true">
											<div className="dest-dot" />
											<div className="dest-dot" />
											<div className="dest-dot" />
										</div>
									</div>
									<div className="dest-text">
										<h3>{destination.name}</h3>
										{destination.location && <p className="dest-location">{destination.location}</p>}
										<p>{destination.detail}</p>
										<a className="dest-map-link" href={destination.link} target="_blank" rel="noopener noreferrer">
											Explore this stop
										</a>
									</div>
								</div>
							)
						})()
					))}
					{!showMoreDestinations && (
						<div className="dest-view-more reveal">
							<button type="button" onClick={() => setShowMoreDestinations(true)}>View More</button>
						</div>
					)}
				</div>
			</section>

			<section id="visit" className="brochure-section reveal">
				<div className="section-shell brochure-inner">
					<div>
						<p className="section-kicker">Visitor Guide</p>
						<h2>Request the New Lee County Visitor Guide</h2>
						<p>
							For a free copy by mail, call{' '}
							<a href="tel:+12763467766">(276) 346-7766</a> or{' '}
							<a href="mailto:tourism@leecountyva.gov">email tourism staff</a>.
						</p>
					</div>
					<a
						className="brochure-download"
						href={visitorGuidePdf}
						target="_blank"
						rel="noopener noreferrer"
					>
						View the Visitor Guide PDF
					</a>
				</div>
			</section>

			<section id="story" className="story-section reveal section-shell">
				<div className="story-image-wrap">
					<img
						className="story-main-image"
						src={justoff}
						alt="Scenic view just off the Wilderness Road"
						width="678"
						height="253"
						loading="lazy"
						decoding="async"
					/>
					<div className="story-inset-image">
						<img src={wilder} alt="Wilderness Road historic scene" width="678" height="382" loading="lazy" decoding="async" />
						<span>Wilderness Road heritage</span>
					</div>
				</div>
				<div className="story-copy">
					<p className="story-kicker">Just off the Wilderness Road</p>
					<h2>Discover Lee County, Virginia and the Cumberland Gap region.</h2>
					<p>
						Lee County invites you to slow down and discover the communities,
						landmarks, and local stories that have shaped the Cumberland Gap
						region for generations.
					</p>
					<p>
						From mountain overlooks and winding trails to historic places,
						performances, and small-town stops, this guide helps you find your
						way through one of Appalachia&apos;s most scenic corners.
					</p>
					<a
						href="https://justoffthewildernessroad.com/Main/Welcome.html/"
						className="learn-link"
						target="_blank"
						rel="noopener noreferrer"
					>
						Read More About the Region
					</a>
				</div>
			</section>

			<section id="contact" className="contact-section reveal section-shell">
				<div className="section-heading">
					<h2>Contact Lee County Tourism</h2>
					<p>Need help planning the trip? Reach out to the tourism office.</p>
				</div>
				<div className="contact-layout">
					<div className="contact-image">
						<div className="contact-brand-art">
							<img src={ilovelee} alt="I Love Lee Virginia" width="682" height="406" loading="lazy" decoding="async" />
							<a href="https://discoverleeva.com/">discoverleeva.com</a>
						</div>
					</div>
					<div className="contact-grid">
						<div>
							<p className="contact-label">Address</p>
							<p>33640 Main Street • Jonesville, VA 24263</p>
						</div>
						<div>
							<p className="contact-label">Phone</p>
							<p>
								<a href="tel:+12765488871">(276) 548-8871</a>
							</p>
						</div>
						<div>
							<p className="contact-label">Fax</p>
							<p>
								<a href="tel:+12763464016">(276) 346-4016</a>
							</p>
						</div>
						<div>
							<p className="contact-label">Email</p>
							<p>
								<a href="mailto:tourism@leecountyva.gov">tourism@leecountyva.gov</a>
							</p>
						</div>
					</div>
				</div>
			</section>

			<section className="partners-section reveal section-shell">
				<h2>Tourism and Regional Partners</h2>
				<div className="partner-grid">
					{partnerLogos.map((partner) => (
						partner.href ? (
							<a
								key={partner.alt}
								className="partner-badge"
								href={partner.href}
								target="_blank"
								rel="noopener noreferrer"
							>
								<img src={partner.image} alt={partner.alt} width={partner.width} height={partner.height} loading="lazy" decoding="async" />
							</a>
						) : (
						<div key={partner.alt} className="partner-badge">
							<img src={partner.image} alt={partner.alt} width={partner.width} height={partner.height} loading="lazy" decoding="async" />
						</div>
						)
					))}
				</div>
			</section>

		</div>
	)
}

export default Home
