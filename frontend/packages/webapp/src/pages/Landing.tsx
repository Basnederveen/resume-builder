import { Box } from '@mui/material'
import LandingNav from '../components/landing/LandingNav'
import Hero from '../components/landing/Hero'
import FeatureGrid from '../components/landing/FeatureGrid'
import HowItWorks from '../components/landing/HowItWorks'
import FeatureShowcase from '../components/landing/FeatureShowcase'
import Faq from '../components/landing/Faq'
import FinalCta from '../components/landing/FinalCta'
import LandingFooter from '../components/landing/LandingFooter'

export default function Landing() {
  return (
    <Box sx={{ bgcolor: 'background.default' }}>
      <LandingNav />
      <Hero />
      <FeatureGrid />
      <HowItWorks />
      <FeatureShowcase />
      <Faq />
      <FinalCta />
      <LandingFooter />
    </Box>
  )
}
