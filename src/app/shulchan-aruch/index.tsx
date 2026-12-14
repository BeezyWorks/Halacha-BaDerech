import { Redirect } from 'expo-router'

/** Old URL (the Shulchan Aruch tab): the chelakim are on Home now. */
export default function Moved() {
  return <Redirect href="/" />
}
