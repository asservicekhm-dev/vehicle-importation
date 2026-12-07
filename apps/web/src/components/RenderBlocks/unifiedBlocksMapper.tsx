import { AboutIntroDeferred } from '@/components/AboutIntro/AboutIntroDeferred';
import { AutoHero } from '@/components/AutoHero';
import { BookingFormDeferred } from '@/components/BookingForm/BookingFormDeferred';
import { CarBrands } from '@/components/CarBrands';
import { Comparison } from '@/components/Comparison';
import { DummySection } from '@/components/DummySection';
import { InspectionChecklist } from '@/components/InspectionChecklist';
import { PageBreadcrumbs } from '@/components/PageBreadcrumbs';
import { PriceListSection } from '@/components/PriceListSection';
import { ServiceFaq } from '@/components/ServiceFaq';
import { SuccessCases } from '@/components/SuccessCases';
import { TestimonialsDeferred } from '@/components/Testimonials/TestimonialsDeferred';
import { TurnkeyRouteDeferred } from '@/components/TurnkeyRoute/TurnkeyRouteDeferred';
import { UkraineCoverage } from '@/components/UkraineCoverage';
import { WhyChooseUs } from '@/components/WhyChooseUs';

import type { UnifiedBlockMapper } from './blockTypes';

export const unifiedBlocksMapper = {
  'dummy-section': (block) => <DummySection {...block} />,
  'auto-hero-block': (block) => <AutoHero {...block} />,
  'price-list-block': (block) => <PriceListSection {...block} />,
  'inspection-checklist-block': (block) => <InspectionChecklist {...block} />,
  'turnkey-route-block': (block) => <TurnkeyRouteDeferred {...block} />,
  'testimonials-block': (block) => <TestimonialsDeferred {...block} />,
  'service-faq-block': (block) => <ServiceFaq {...block} />,
  'booking-form-block': (block) => <BookingFormDeferred {...block} />,
  'about-intro-block': (block) => <AboutIntroDeferred {...block} />,
  'why-choose-us-block': (block) => <WhyChooseUs {...block} />,
  'success-cases-block': (block) => <SuccessCases {...block} />,
  'comparison-block': (block) => <Comparison {...block} />,
  'ukraine-coverage-block': (block) => <UkraineCoverage {...block} />,
  'car-brands-block': (block) => <CarBrands {...block} />,
  'page-breadcrumbs-block': (block) => <PageBreadcrumbs {...block} />,
} satisfies UnifiedBlockMapper;
