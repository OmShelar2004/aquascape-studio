import Link from 'next/link';
import { Nav } from '@/components/layout/nav';
import { sampleDesign } from '@/components/projects/sample-design';
import { buttonClass } from '@/components/ui/button';
import { LazyTankCanvas } from '@/editor/3d/lazy-tank-canvas';

const steps = [
  {
    title: 'Enter your tank',
    text: 'Type its length, width, height, glass and water level, or start from a common size. The 3D tank redraws to match.',
  },
  {
    title: 'Arrange the stone',
    text: 'Add stone, wood and plants, then move, turn and resize them. Nothing can end up outside the glass.',
  },
  {
    title: 'Read off the measurements',
    text: 'Select any piece to see how far it sits from each pane, then place the real one with a ruler.',
  },
];

export default function Home() {
  return (
    <main>
      <div className="room flex min-h-dvh flex-col">
        <Nav />
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5 px-5 pt-6 sm:px-8">
          <h1 className="max-w-2xl text-5xl leading-[1.05] sm:text-6xl">
            Build the scape before you buy the stone
          </h1>
          <div className="grid max-w-sm gap-4">
            <p className="text-lichen">
              Plan your aquarium in 3D at real centimetre scale, then recreate it in the glass.
            </p>
            <Link href="/create" className={buttonClass('primary', 'h-11 justify-self-start px-5')}>
              New design
            </Link>
          </div>
        </div>
        <div
          role="img"
          aria-label="A 60 cm sample tank with stone, driftwood and plants. Drag to turn it."
          className="relative min-h-96 flex-1"
        >
          <div className="absolute inset-0">
            <LazyTankCanvas document={sampleDesign} />
          </div>
        </div>
      </div>
      <section className="grid gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_2fr]">
        <h2 className="text-4xl">From measurements to a planted tank</h2>
        <ol className="grid gap-8 border-l border-line pl-8">
          {steps.map(({ title, text }, i) => (
            <li key={title} className="grid grid-cols-[2rem_1fr]">
              <span aria-hidden className="font-display text-2xl text-ochre">
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="max-w-lg text-lichen">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <footer className="border-t border-line px-5 py-8 text-sm text-lichen sm:px-8">
        Designs are saved in your own browser. The stone, wood and plant models are generated, not
        scanned from real pieces.
      </footer>
    </main>
  );
}
