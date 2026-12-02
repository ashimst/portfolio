import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SEO from '../components/SEO';
import PageHeader from '../components/read/PageHeader';
import { Wrap } from '../components/ui/Section';
import { formatDay, notesByDate, readingMinutes } from '../components/read/util';

export default function Notes() {
  return (
    <>
      <SEO
        title="Notes"
        description="Short technical study notes by Ashim Shrestha on reinforcement learning, graph neural networks, object detection and meta-learning."
      />

      <PageHeader
        title="Notes"
        intro="Short notes I keep while studying a method or reading a conference: what it does, why it works, and how to implement it."
      />

      <Wrap className="pb-8">
        <ol>
          {notesByDate.map((note) => (
            <li key={note.slug} className="read-row group relative border-b border-border">
              <div className="grid gap-3 py-9 sm:py-11 md:grid-cols-[10rem_minmax(0,1fr)_auto] md:gap-10">
                <p className="font-mono tabular text-[13px] text-text-tertiary md:pt-2.5">
                  <time dateTime={note.date}>{formatDay(note.date)}</time>
                </p>

                <div className="min-w-0">
                  <h2 className="font-display max-w-[30ch] text-[clamp(1.5rem,2.8vw,2.25rem)] font-[640] leading-[1.06] tracking-[-0.03em] text-text-primary">
                    <Link to={`/notes/${note.slug}`} className="after:absolute after:inset-0 after:content-['']">
                      <span className="link-underline">{note.title}</span>
                    </Link>
                  </h2>
                  <p className="mt-3 max-w-[62ch] text-pretty text-[1.0625rem] leading-[1.65] text-text-secondary">
                    {note.description}
                  </p>
                  {note.tags?.length > 0 && (
                    <p className="mt-4 text-[14px] text-text-tertiary">
                      {note.tags.join(' · ')}
                    </p>
                  )}
                </div>

                <p className="flex items-center gap-3 text-[14px] text-text-tertiary md:flex-col md:items-end md:justify-between md:pt-2.5">
                  <span className="font-mono tabular">{readingMinutes(note.content)} min read</span>
                  <ArrowRight
                    size={20}
                    strokeWidth={1.8}
                    aria-hidden
                    className="hidden text-accent transition-transform duration-200 group-hover:translate-x-[3px] md:block"
                  />
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Wrap>
    </>
  );
}
