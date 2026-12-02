import { useCallback, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, FileText, Globe, Play, Presentation } from 'lucide-react';
import { Github } from '../utils/icons.jsx';
import SEO from '../components/SEO';
import { Wrap } from '../components/ui/Section';
import Glass from '../components/ui/Glass';
import StatusBadge from '../components/StatusBadge';
import TagList from '../components/TagList';
import MarkdownRenderer from '../components/MarkdownRenderer';
import ProjectVisual from '../components/visuals/ProjectVisual';
import { projectImages } from '../components/visuals/existingImages';
import Lightbox from '../components/experience/Lightbox';
import projects from '../data/projects.json';

function resourcesOf(p) {
  return [
    { label: 'View code on GitHub', short: 'GitHub', url: p.github, Icon: Github },
    { label: 'Read the paper', short: 'Paper', url: p.paper, Icon: FileText },
    { label: 'Visit the website', short: 'Website', url: p.website, Icon: Globe },
    { label: 'Watch the video', short: 'Video', url: p.video, Icon: Play },
    { label: 'See the poster', short: 'Poster', url: p.poster, Icon: FileText },
    { label: 'See the slides', short: 'Slides', url: p.presentation, Icon: Presentation },
    ...(p.downloads ?? [])
      .map((d) => (typeof d === 'string' ? { url: d, name: d.split('/').pop() } : { url: d.url ?? d.file, name: d.label ?? d.name }))
      .filter((d) => d.url)
      .map((d) => ({ label: `Download ${d.name}`, short: d.name, url: d.url, Icon: Download, download: true })),
  ].filter((r) => r.url);
}

// Some write-ups restate facts as one-line sections ("## Status / Research").
// Lift those into the facts list instead of rendering them as headings.
const FACT_SECTIONS = { status: null, 'research areas': 'Areas', 'paper status': 'Paper' };
function splitFacts(md = '') {
  const extra = [];
  const body = md.replace(/^##\s+([^\n]+)\n+([^\n#][^\n]*)\s*(?=\n##\s|$)/gm, (all, head, value) => {
    const key = head.trim().toLowerCase();
    if (!(key in FACT_SECTIONS)) return all;
    if (FACT_SECTIONS[key]) extra.push({ term: FACT_SECTIONS[key], value: value.trim() });
    return '';
  });
  return { body: body.trim(), extra };
}

const hostOf = (url) => {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
};

export default function ProjectDetail() {
  const { slug } = useParams();
  const i = projects.findIndex((p) => p.slug === slug);
  const project = projects[i];

  const [shot, setShot] = useState(null);
  const [origin, setOrigin] = useState(null);
  const trigger = useRef(null);

  const close = useCallback(() => {
    setShot(null);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }, []);

  if (!project) {
    return (
      <Wrap className="flex min-h-[70svh] flex-col items-start justify-center pt-32">
        <SEO title="Project not found" />
        <h1 className="font-display text-[clamp(2.4rem,6vw,4.5rem)] font-[700] leading-[0.95] tracking-[-0.04em] text-text-primary">
          No project at this address
        </h1>
        <p className="mt-5 text-text-secondary">The link may be old. Every project is listed on the projects page.</p>
        <Link to="/projects" className="btn btn-primary mt-8">
          <ArrowLeft size={17} /> See all projects
        </Link>
      </Wrap>
    );
  }

  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const resources = resourcesOf(project);
  // The header poster already shows the hero image; a gallery of just that adds nothing.
  const images = projectImages(project).filter((img, _, all) => !(all.length === 1 && img.src === project.heroImage));
  // A short write-up gets a short header, so the page doesn't read as empty.
  const { body, extra } = splitFacts(project.longDescription);
  const brief = body.length < 600;
  const stack = project.technologies?.length ? project.technologies : project.tags;

  const openShot = (index, e) => {
    const r = e.currentTarget.getBoundingClientRect();
    trigger.current = e.currentTarget;
    setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    setShot(index);
  };

  return (
    <article>
      <SEO title={project.title} description={project.shortDescription || project.subtitle} />

      {/* Header: the work, full width, with a glass plate over its lower edge */}
      <Wrap className="pt-24 sm:pt-28">
        <Link
          to="/projects"
          className="group mb-5 inline-flex min-h-11 items-center gap-2 text-[14.5px] font-medium text-text-secondary transition-colors hover:text-text-primary"
        >
          <ArrowLeft size={16} aria-hidden className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-x-[3px]" />
          All projects
        </Link>

        <div
          className={`relative overflow-hidden rounded-[20px] border border-border bg-surface-alt ${brief ? 'h-[clamp(240px,40vh,420px)]' : 'h-[clamp(300px,58vh,620px)]'}`}
        >
          <ProjectVisual project={project} priority fit="auto" alt={`${project.title}: ${project.subtitle}`} />
          {/* the plate below sits on ground, not on the picture's brightest edge */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-surface via-surface/55 to-transparent" />
        </div>

        <Glass className="relative z-10 mx-2 -mt-20 p-6 sm:mx-8 sm:-mt-24 sm:p-9 lg:mx-14 lg:p-11">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-text-secondary">
            <StatusBadge status={project.status} />
            <span className="inline-flex items-center gap-3">
              <span className="font-mono tabular text-text-primary">{project.year}</span>
              <span aria-hidden className="h-1 w-1 rounded-full bg-text-tertiary" />
              <span>{project.category}</span>
            </span>
          </div>
          <h1 className="mt-5 font-display text-[clamp(2.3rem,6vw,5.2rem)] font-[700] leading-[0.95] tracking-[-0.04em] text-text-primary">
            {project.title}
          </h1>
          <p className="mt-4 max-w-[46ch] text-[clamp(1.05rem,1.6vw,1.35rem)] leading-[1.45] text-text-secondary">
            {project.subtitle}
          </p>
          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <TagList tags={project.tags} className="max-w-[48rem]" />
            {resources.length > 0 && (
              <div className="flex flex-wrap gap-3 lg:shrink-0">
                {resources.slice(0, 2).map(({ label, url, Icon, download }, k) => (
                  <a
                    key={url}
                    href={url}
                    {...(download ? { download: true } : { target: '_blank', rel: 'noreferrer' })}
                    className={`btn ${k === 0 ? 'btn-primary' : 'btn-glass glass'} w-full sm:w-auto`}
                  >
                    <Icon size={17} /> {label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </Glass>
      </Wrap>

      {/* Write-up and key facts */}
      <Wrap className="py-20 sm:py-28">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 max-w-[70ch]">
            {project.shortDescription && !body.includes(project.shortDescription) && (
              <p className="mb-10 font-display text-[clamp(1.3rem,2vw,1.65rem)] font-[520] leading-[1.4] tracking-[-0.015em] text-text-primary">
                {project.shortDescription}
              </p>
            )}
            <MarkdownRenderer content={body} />
            <div className="mt-12 lg:hidden">
              <Glass className="p-6">
                <Facts project={project} stack={stack} resources={resources} extra={extra} />
              </Glass>
            </div>
          </div>

          <aside aria-label="Key facts" className="hidden lg:block">
            <Glass className="sticky top-28 p-6">
              <Facts project={project} stack={stack} resources={resources} extra={extra} />
            </Glass>
          </aside>
        </div>
      </Wrap>

      {/* Images: only files that exist */}
      {images.length > 0 && (
        <section aria-labelledby="photos-title" className="pb-20 sm:pb-28">
          <Wrap>
            <h2
              id="photos-title"
              className="mb-8 font-display text-[clamp(1.8rem,3.4vw,2.8rem)] font-[650] leading-[1] tracking-[-0.035em] text-text-primary"
            >
              Images
            </h2>
            <ul className={`grid gap-4 ${images.length > 1 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'max-w-[44rem]'}`}>
              {images.map((img, k) => (
                <li key={img.src}>
                  <button
                    type="button"
                    onClick={(e) => openShot(k, e)}
                    aria-label={`Open photograph${img.caption ? `: ${img.caption}` : ` ${k + 1}`}`}
                    className="group block aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-border bg-surface-alt transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.99]"
                  >
                    <img
                      src={img.src}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </Wrap>
          <Lightbox images={images} index={shot} origin={origin} onClose={close} onIndex={setShot} />
        </section>
      )}

      {/* Previous / next */}
      <nav aria-label="More projects" className="border-t border-border">
        <Wrap className="grid gap-4 py-10 sm:grid-cols-2 sm:py-12">
          <Neighbour project={prev} dir="prev" />
          <Neighbour project={next} dir="next" />
        </Wrap>
      </nav>
    </article>
  );
}

function Facts({ project, stack, resources, extra = [] }) {
  return (
    <dl className="divide-y divide-border text-[14.5px]">
      <Fact term="Status">
        <StatusBadge status={project.status} />
      </Fact>
      <Fact term="Year">
        <span className="font-mono tabular text-text-primary">{project.year}</span>
      </Fact>
      <Fact term="Field">{project.category}</Fact>
      {extra.map((f) => (
        <Fact key={f.term} term={f.term} stacked={f.value.length > 24}>
          {f.value}
        </Fact>
      ))}
      {stack?.length > 0 && (
        <Fact term="Built with" stacked>
          <span className="leading-[1.7]">{stack.join(', ')}</span>
        </Fact>
      )}
      {resources.length > 0 && (
        <Fact term="Links" stacked>
          <ul className="-my-1">
            {resources.map(({ short, url, Icon, download }) => (
              <li key={url}>
                <a
                  href={url}
                  {...(download ? { download: true } : { target: '_blank', rel: 'noreferrer' })}
                  className="group flex min-h-11 items-center gap-2.5 text-text-primary"
                >
                  <Icon size={16} className="text-text-tertiary" />
                  <span className="link-underline">{download ? short : `${short}, ${hostOf(url)}`}</span>
                  <ArrowUpRight size={15} aria-hidden className="ml-auto text-text-tertiary transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </li>
            ))}
          </ul>
        </Fact>
      )}
    </dl>
  );
}

function Fact({ term, children, stacked = false }) {
  return (
    <div className={`py-3.5 first:pt-0 last:pb-0 ${stacked ? 'space-y-2' : 'flex items-center justify-between gap-4'}`}>
      <dt className="text-[13.5px] text-text-tertiary">{term}</dt>
      <dd className="text-text-secondary">{children}</dd>
    </div>
  );
}

function Neighbour({ project, dir }) {
  const next = dir === 'next';
  return (
    <Link
      to={`/projects/${project.slug}`}
      aria-label={`${next ? 'Next' : 'Previous'} project: ${project.title}`}
      className={`group flex items-center gap-5 rounded-[16px] p-2 transition-transform duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 ${next ? 'sm:flex-row-reverse sm:text-right' : ''}`}
    >
      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-[12px] border border-border sm:h-24 sm:w-36">
        <div className="h-full w-full transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]">
          <ProjectVisual project={project} />
        </div>
      </div>
      <div className="min-w-0">
        <p className={`flex items-center gap-1.5 text-[13.5px] text-text-tertiary ${next ? 'sm:justify-end' : ''}`}>
          {next ? null : <ArrowLeft size={14} aria-hidden />}
          {next ? 'Next' : 'Previous'}
          {next ? <ArrowRight size={14} aria-hidden /> : null}
        </p>
        <p className="mt-1 font-display text-[clamp(1.25rem,2vw,1.6rem)] font-[620] leading-[1.1] tracking-[-0.02em] text-text-primary">
          {project.title}
        </p>
      </div>
    </Link>
  );
}
