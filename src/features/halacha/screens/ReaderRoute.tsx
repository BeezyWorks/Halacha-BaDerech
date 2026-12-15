import { useLocalSearchParams } from 'expo-router'
import React from 'react'
import { useWindowDimensions } from 'react-native'

import { chelekOf } from '../works'
import { PageReaderScreen } from './PageReaderScreen'
import { ReaderScreen } from './ReaderScreen'

/** Tablets and wide windows: the page, with the nosei keilim in panels around the text. */
const PAGE_AT = 700

/** A siman: on a wide screen as a page (Shulchan Aruch and Mishna Berura), otherwise the reading column. */
export function ReaderRoute() {
  const { sefer } = useLocalSearchParams<{ sefer: string }>()
  const { width } = useWindowDimensions()
  const chelek = chelekOf(sefer)
  // The Kitzur and the Aruch HaShulchan have no nosei keilim: they keep the reading column.
  const page =
    width >= PAGE_AT && ['oc', 'yd', 'eh', 'cm'].includes(chelek) && !sefer.startsWith('ahs-')
  return page ? <PageReaderScreen /> : <ReaderScreen />
}
