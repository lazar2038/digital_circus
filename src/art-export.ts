import { Scene } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { gangle, gummigoo, princess, ragatha } from './characters'
import { truck } from './geometry'

export async function makeArt(name: string) {
  const scene = new Scene()
  const models = {
    gummigoo: () => gummigoo(scene).root,
    gangle: () => gangle(scene).root,
    ragatha: () => ragatha(scene).root,
    loolilalu: () => princess(scene).root,
    'truck-cherry': () => truck(scene, '#c24473', '#e8b478', true).g,
    'truck-syrup': () => truck(scene, '#b35c7e', '#e3a76e').g,
    'truck-spare': () => truck(scene, '#629b92', '#e4b27b').g,
  }
  const root = models[name as keyof typeof models]()
  root.name = name
  root.updateMatrixWorld(true)
  return await new GLTFExporter().parseAsync(scene, { binary: true }) as ArrayBuffer
}
