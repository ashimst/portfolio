import { ArrowRight } from 'lucide-react';
import SEO from '../components/SEO';
import Button from '../components/ui/Button';
import { Wrap } from '../components/ui/Section';

export default function NotFound() {
  return (
    <Wrap className="flex min-h-[80svh] flex-col justify-center pt-32">
      <SEO title="Page not found" />
      <h1 className="font-display text-[clamp(3rem,9vw,7rem)] font-[700] leading-[0.9] tracking-[-0.04em] text-text-primary">
        Off the map.
      </h1>
      <p className="mt-6 max-w-[42ch] text-lg text-text-secondary">
        This page doesn't exist, or it moved. The research, projects and notes are all reachable from the home page.
      </p>
      <div className="mt-8">
        <Button to="/">Back to home <ArrowRight size={17} data-nudge /></Button>
      </div>
    </Wrap>
  );
}
