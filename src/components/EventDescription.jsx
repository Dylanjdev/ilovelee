import { eventDescriptionContent } from '../lib/eventDirectory'

function EventDescription({ description, className, linkClassName }) {
  const { text, flyerUrl } = eventDescriptionContent(description)

  return (
    <>
      {text && <p className={className}>{text}</p>}
      {flyerUrl && (
        <a
          className={`event-flyer-link${linkClassName ? ` ${linkClassName}` : ''}`}
          href={flyerUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          View event flyer
        </a>
      )}
    </>
  )
}

export default EventDescription
