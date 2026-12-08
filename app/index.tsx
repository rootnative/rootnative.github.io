import { useBreakpointValue, useTheme } from '@rootnative/core'
import { Motion, useScroll } from '@rootnative/inertia'
import { toMetadata, type PageMeta } from '@rootnative/seo'
import { PageHead } from '@rootnative/seo/expo-router'
import { organization, webSite } from '@rootnative/seo/schema'
import { useMemo, useRef, useState } from 'react'
import { StyleSheet, View, type ScrollViewInstance } from 'react-native'

import { DepthGauge, type DepthZone } from '../components/depth-gauge'
import { HomeHero } from '../components/home-hero'
import { ProjectCard } from '../components/project-card'
import { type NetworkLayout } from '../components/root-network'
import { SeedBank } from '../components/seed-bank'
import { SiteFooter } from '../components/site-footer'
import { SoilLayer } from '../components/soil-layer'
import { GROUPS, LIBRARIES, LINKS } from '../lib/libraries'
import { MAINTAINER, ORG_LOGO, PAGE_DESCRIPTION, PAGE_TITLE, SHARE_CARD, site } from '../lib/site'

const JSON_LD = [
  {
    ...organization({
      name: site.name,
      url: site.url,
      logo: ORG_LOGO,
      sameAs: [LINKS.org],
    }),
    // `organization()` takes no founder, and `JsonLd` takes extra keys.
    founder: { '@type': 'Person', ...MAINTAINER },
  },
  webSite({ name: site.name, url: site.url }),
]

const PAGE_META = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  url: '/',
  ...SHARE_CARD,
} satisfies PageMeta

/**
 * From Expo SDK 58 the static export writes the head from this export, not
 * from `PageHead`. `PageHead` still writes the JSON-LD, which `Metadata` has no
 * field for, and the head after a client navigation.
 */
export function generateMetadata() {
  return toMetadata(site, PAGE_META)
}

/** The depth label of each layer, from the top down. */
const DEPTHS = ['01 · TOPSOIL', '02 · SUBSOIL', '03 · SEED BANK']

export default function HomeScreen() {
  const theme = useTheme()
  const layout = useBreakpointValue<NetworkLayout>({ compact: 'tall', expanded: 'wide' })
  const scrollRef = useRef<ScrollViewInstance>(null)
  const { scrollY, maxScrollY, onScroll } = useScroll()
  // "Dig in" scrolls to the layers. The page scrolls inside a `ScrollView`, not
  // the document, so an `#anchor` link would not move it.
  const [layers, setLayers] = useState({ y: 0, height: 0 })
  // The depth gauge names the part of the ground that is on the screen: the
  // soil of the hero, each layer, then the bedrock of the footer.
  const [groundY, setGroundY] = useState(0)
  const [layerTops, setLayerTops] = useState<number[]>([])
  const setLayerTop = (index: number, y: number) =>
    setLayerTops((tops) => (tops[index] === y ? tops : Object.assign([...tops], { [index]: y })))
  const zones = useMemo<DepthZone[]>(
    () => [
      { from: groundY, name: 'ROOTS' },
      ...DEPTHS.flatMap((depth, index) => {
        const top = layerTops[index]
        return top === undefined
          ? []
          : [{ from: layers.y + top, name: depth.split(' · ')[1] ?? depth }]
      }),
      { from: layers.y + layers.height, name: 'BEDROCK' },
    ],
    [groundY, layers, layerTops],
  )

  return (
    <>
      <PageHead {...PAGE_META} jsonLd={JSON_LD} />
      <Motion.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={styles.scroll}
      >
        <HomeHero
          onDigIn={() => scrollRef.current?.scrollTo({ y: layers.y, animated: true })}
          onGroundLayout={setGroundY}
        />

        <View
          onLayout={({ nativeEvent }) =>
            setLayers({ y: nativeEvent.layout.y, height: nativeEvent.layout.height })
          }
        >
          {GROUPS.map(({ group, title, description }, index) => {
            const libraries = LIBRARIES.filter((library) => library.group === group)
            return (
              <SoilLayer
                key={group}
                index={index}
                depth={DEPTHS[index] ?? ''}
                title={title}
                description={description}
                layout={layout}
                columns={libraries.length > 3 ? 2 : libraries.length}
                onLayout={({ nativeEvent }) => setLayerTop(index, nativeEvent.layout.y)}
              >
                {libraries.map((library) => (
                  <ProjectCard key={library.name} {...library} />
                ))}
              </SoilLayer>
            )
          })}
          <SoilLayer
            index={GROUPS.length}
            depth={DEPTHS[GROUPS.length] ?? ''}
            title="Built with Root Native"
            description="Apps that grew from these roots. Add your app with a pull request."
            layout={layout}
            columns={1}
            onLayout={({ nativeEvent }) => setLayerTop(GROUPS.length, nativeEvent.layout.y)}
          >
            <SeedBank />
          </SoilLayer>
        </View>

        <SiteFooter />
      </Motion.ScrollView>
      <DepthGauge
        scrollY={scrollY}
        maxScrollY={maxScrollY}
        zones={zones}
        size={layout === 'wide' ? 'large' : 'small'}
      />
    </>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
})
