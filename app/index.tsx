import { useBreakpointValue } from '@rootnative/core'
import { Motion, useScroll, useValueChange } from '@rootnative/inertia'
import { useDerivedValue } from '@rootnative/inertia/reanimated'
import { toMetadata, type PageMeta } from '@rootnative/seo'
import { PageHead } from '@rootnative/seo/expo-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Dimensions,
  Platform,
  StyleSheet,
  View,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native'

import { DepthGauge, gaugeRoom, type DepthZone } from '../components/depth-gauge'
import { HomeHero } from '../components/home-hero'
import { Fireworks } from '../components/new-year'
import { CARD_MARGIN, ProjectCard } from '../components/project-card'
import { type NetworkLayout } from '../components/root-network'
import { SeasonSky } from '../components/season'
import { SeedBank } from '../components/seed-bank'
import { SiteFooter } from '../components/site-footer'
import { SiteHeader } from '../components/site-header'
import { PageWidth } from '../components/soil'
import { SoilLayer } from '../components/soil-layer'
import { GROUPS, LIBRARIES } from '../lib/libraries'
import { PAGE_DESCRIPTION, PAGE_TITLE, SHARE_CARD, site } from '../lib/site'
import { projectList, siteData } from '../lib/structured-data'

const JSON_LD = [...siteData(), projectList()]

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

/** How long the card of a pressed node keeps its ring, in milliseconds. The scroll to the card is in that time. */
const HIGHLIGHT_TIME = 2800

export default function HomeScreen() {
  const layout = useBreakpointValue<NetworkLayout>({ compact: 'tall', expanded: 'wide' })
  const scrollRef = useRef<ScrollViewInstance>(null)
  const { scrollY, maxScrollY, onScroll } = useScroll()
  // "Dig in" scrolls to the ground line, so the visitor sees the roots grow. The
  // page scrolls inside a `ScrollView`, not the document, so an `#anchor` link
  // would not move it.
  // A layout position is from the top of the parent, and `main` starts below the
  // header. So each position in `main` gets the top of `main` added.
  const [mainY, setMainY] = useState(0)
  const [layersInMain, setLayersInMain] = useState({ y: 0, height: 0 })
  const layers = useMemo(
    () => ({ y: mainY + layersInMain.y, height: layersInMain.height }),
    [mainY, layersInMain],
  )
  // The depth gauge names the part of the ground that is on the screen: the
  // soil of the hero, each layer, then the bedrock of the footer.
  const [groundInMain, setGroundInMain] = useState(0)
  const groundY = groundInMain > 0 ? mainY + groundInMain : 0
  const [layerTops, setLayerTops] = useState<number[]>([])
  // The layers carry on the taproot of the hero, so they wait for it. A visitor
  // who jumps past the hero never sees that root grow, so then they don't wait.
  const [taprootGrown, setTaprootGrown] = useState(false)
  const pastGround = useDerivedValue(() => groundY > 0 && scrollY.value > groundY, [groundY])
  useValueChange(pastGround, (past) => {
    if (past) {
      setTaprootGrown(true)
    }
  })
  // The footer stops short of the depth gauge where the page has no margin for
  // it. The width is 0 until the first layout, so the static export and the
  // first render agree.
  const [pageWidth, setPageWidth] = useState(0)
  const gauge = layout === 'wide' ? 'large' : 'small'
  // A press on a node of the root network scrolls to the card of the project.
  const layersRef = useRef<ViewInstance>(null)
  const cards = useRef<Record<string, ViewInstance | null>>({})
  const [opened, setOpened] = useState<{ name: string } | null>(null)
  useEffect(() => {
    if (!opened) {
      return
    }
    const timer = setTimeout(() => setOpened(null), HIGHLIGHT_TIME)
    return () => clearTimeout(timer)
  }, [opened])
  const openProject = (name: string) => {
    const card = cards.current[name]
    if (!card || !layersRef.current) {
      return
    }
    card.measureLayout(layersRef.current, (_x, y, _width, height) => {
      const above = Math.max(CARD_MARGIN, (Dimensions.get('window').height - height) / 2)
      scrollRef.current?.scrollTo({ y: layers.y + y - above, animated: true })
    })
    if (Platform.OS === 'web') {
      // The next Tab goes on from the card. A focus that scrolls would stop the smooth scroll.
      ;(card as unknown as HTMLElement).focus({ preventScroll: true })
    }
    setOpened({ name })
  }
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
        onLayout={({ nativeEvent }) => setPageWidth(nativeEvent.layout.width)}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scroll}
      >
        {/* Behind the header and the hero, down to the ground. */}
        <View style={[styles.sky, { height: groundY }]}>
          <SeasonSky />
          <Fireworks />
        </View>
        <PageWidth>
          <SiteHeader />
        </PageWidth>
        <View role="main" onLayout={({ nativeEvent }) => setMainY(nativeEvent.layout.y)}>
          <HomeHero
            onDigIn={() => scrollRef.current?.scrollTo({ y: groundY, animated: true })}
            onGroundLayout={setGroundInMain}
            onTaprootGrown={() => setTaprootGrown(true)}
            onOpenProject={openProject}
          />

          <View
            ref={layersRef}
            onLayout={({ nativeEvent }) =>
              setLayersInMain({ y: nativeEvent.layout.y, height: nativeEvent.layout.height })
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
                  taprootGrown={taprootGrown}
                  columns={libraries.length > 3 ? 2 : libraries.length}
                  onLayout={({ nativeEvent }) => setLayerTop(index, nativeEvent.layout.y)}
                >
                  {libraries.map((library) => (
                    <ProjectCard
                      key={library.name}
                      ref={(card) => {
                        cards.current[library.name] = card
                      }}
                      highlighted={opened?.name === library.name}
                      {...library}
                    />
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
              taprootGrown={taprootGrown}
              columns={1}
              onLayout={({ nativeEvent }) => setLayerTop(GROUPS.length, nativeEvent.layout.y)}
            >
              <SeedBank />
            </SoilLayer>
          </View>
        </View>

        <SiteFooter gaugeRoom={gaugeRoom(gauge, pageWidth)} />
      </Motion.ScrollView>
      <DepthGauge scrollY={scrollY} maxScrollY={maxScrollY} zones={zones} size={gauge} />
    </>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  sky: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
})
