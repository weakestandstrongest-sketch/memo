import chart from '../assets/home/chart.svg';
import galaxy from '../assets/home/galaxy.svg';
import moon from '../assets/home/moon.svg';
import sphere from '../assets/home/sphere.svg';
import moonWindow from '../assets/home/window.svg';
import { pictureOfDay } from '../utils/dailyPicture';

/** The five pictures: black dots and lines only, to sit in the monochrome design. (Original drawings for this app.) */
const PICTURES = [
  { src: chart, alt: '目盛りのついた黒い星図盤。天の川と、線で結ばれた星座。' },
  { src: moon, alt: '大きな月の前で、黒い毛のすみが丘に座り、星へ手をのばしている。' },
  { src: moonWindow, alt: '夜の窓辺に、黒い毛のすみが座っている。窓の外に月と星座、手前に本と植木。' },
  { src: galaxy, alt: '開いた本から、星の渦が立ちのぼっている。' },
  { src: sphere, alt: '真ん中に星を置いた、細い線の天球儀。' },
];

/** The picture at the top of the memo list. A different one each day, in random order. */
export function HomeIllustration({ className, date }: { className?: string; date: Date }) {
  const picture = PICTURES[pictureOfDay(date, PICTURES.length)];
  return <img key={picture.src} className={className} src={picture.src} alt={picture.alt} draggable={false} />;
}
