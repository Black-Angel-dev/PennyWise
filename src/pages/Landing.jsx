import Nav from '../components/landing/Nav.jsx'
import Hero from '../components/landing/Hero.jsx'
import TrustStrip from '../components/landing/TrustStrip.jsx'
import Problem from '../components/landing/Problem.jsx'
import PhotoGallery from '../components/landing/PhotoGallery.jsx'
import Features from '../components/landing/Features.jsx'
import AskPenny from '../components/landing/AskPenny.jsx'
import HowItWorks from '../components/landing/HowItWorks.jsx'
import Analytics from '../components/landing/Analytics.jsx'
import Testimonials from '../components/landing/Testimonials.jsx'
import Pricing from '../components/landing/Pricing.jsx'
import FinalCTA from '../components/landing/FinalCTA.jsx'
import { CursorSpotlight } from '../components/ui/Cursor.jsx'
import CoinRain from '../components/ui/CoinRain.jsx'

export default function Landing() {
  return (
    <div className="overflow-x-hidden relative">
      <CoinRain />
      <CursorSpotlight />
      <Nav />
      <Hero />
      <TrustStrip />
      <Problem />
      <PhotoGallery />
      <Features />
      <AskPenny />
      <HowItWorks />
      <Analytics />
      <Testimonials />
      <Pricing />
      <FinalCTA />
    </div>
  )
}
