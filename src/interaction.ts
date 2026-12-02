import * as T from 'three'

export type Picking = 'circles' | 'glow'
export type Prop = { object:T.Object3D, at:T.Vector3, color:string, sound:string, radius:number }
const bbox = new T.Box3()
const inverse = new T.Matrix4()
const local = new T.Ray()
const intersection = new T.Vector3()
const closest = new T.Vector3()

export class Props {
  private models = new Map<string,{object:T.Object3D,color:string,sound:string,radius:number,meshes:T.Mesh[]}>()
  private glow = new T.Group()
  private outline: { rim:T.Mesh<T.BufferGeometry,T.ShaderMaterial>; halo:T.Mesh<T.BufferGeometry,T.ShaderMaterial> }[] = []

  constructor(scene:T.Scene, models:Record<string,[T.Object3D,string,string,number]>, private spots:Map<string,T.Vector3>){
    scene.add(this.glow)
    for(const [id,[object,color,sound,radius]] of Object.entries(models)){
      const meshes:T.Mesh[]=[]
      object.traverse(node=>{
        if(node instanceof T.Mesh && !(node instanceof T.SkinnedMesh) && !(node instanceof T.InstancedMesh) &&
          !(node.material instanceof T.MeshBasicMaterial && node.material.transparent)){
          node.geometry.computeBoundingBox()
          meshes.push(node)
        }
      })
      this.models.set(id,{object,color,sound,radius,meshes})
    }
  }

  detail(id:string):Prop|undefined {
    const model=this.models.get(id),at=this.spots.get(id)
    if(model&&at)return {...model,at}
  }

  private visible(source:T.Object3D,root:T.Object3D) {
    let node:T.Object3D|null=source
    while(node){
      if(!node.visible)return false
      if(node===root)return true
      node=node.parent
    }
    return false
  }

  hit(ray:T.Ray, ids:string[], near?:T.Vector3) {
    let nearest=Infinity,result:string|undefined
    for(const id of ids){
      const model=this.models.get(id), at=this.spots.get(id)
      if(!model||!at||!model.object.visible)continue
      if(near){
        const offset=near.distanceTo(at)
        if(offset<model.radius*.76&&offset<nearest){
          nearest=offset;result=id
          continue
        }
      }
      const depth=closest.copy(at).sub(ray.origin).dot(ray.direction)
      if(depth<.02)continue
      const distance=ray.distanceToPoint(at)
      let meshDepth=Infinity
      if(distance<model.radius+3.0){
        for(const mesh of model.meshes){
          const box=mesh.geometry.boundingBox
          if(!box||!this.visible(mesh,model.object))continue
          inverse.copy(mesh.matrixWorld).invert()
          local.copy(ray).applyMatrix4(inverse)
          bbox.copy(box).expandByScalar(.008)
          if(local.intersectBox(bbox,intersection)){
            const hit=intersection.applyMatrix4(mesh.matrixWorld).sub(ray.origin).dot(ray.direction)
            meshDepth=Math.min(meshDepth,hit)
          }
        }
      }
      const candidate=Number.isFinite(meshDepth)
        ? Math.max(.02,meshDepth)+Math.min(1.10,distance)*.33
        : distance<model.radius ? depth+1.1+distance*.6 : Infinity
      if(candidate < nearest){nearest=candidate;result=id}
    }
    return result
  }

  private shell(){
    function layer(spread:number,alpha:number,additive:boolean){
      const material=new T.ShaderMaterial({
        uniforms:{spread:{value:spread},strength:{value:alpha},shade:{value:new T.Color()}},
        depthTest:true,depthWrite:false,transparent:true,side:T.BackSide,blending:additive?T.AdditiveBlending:T.NormalBlending,toneMapped:false,
        vertexShader:`uniform float spread; varying float facing;
          void main(){
            vec4 pos=modelViewMatrix*vec4(position,1.0);
            vec3 n=normalize(normalMatrix*normal);
            facing=abs(dot(n,normalize(pos.xyz)));
            pos.xyz+=n*spread;
            gl_Position=projectionMatrix*pos;
          }`,
        fragmentShader:`uniform vec3 shade; uniform float strength; varying float facing;
          void main(){
            gl_FragColor=vec4(shade,strength*(.37+.63*smoothstep(.02,.44,facing)));
            #include <colorspace_fragment>
          }`,
      })
      const mesh=new T.Mesh(new T.BufferGeometry(),material)
      mesh.matrixAutoUpdate=false
      mesh.frustumCulled=false
      mesh.renderOrder=119
      return mesh
    }
    const rim=layer(.041,.82,false),halo=layer(.111,.25,true)
    halo.renderOrder=118
    this.glow.add(halo,rim)
    return {rim,halo}
  }

  update(ids:string[],time:number){
    let used=0
    for(const id of ids){
      const model=this.models.get(id)
      if(!model)continue
      for(const surface of model.meshes.filter(mesh=>this.visible(mesh,model.object)).slice(0,8)){
        const shell=this.outline[used]??(this.outline[used]=this.shell())
        for(const layer of [shell.rim,shell.halo]){
          layer.visible=true
          layer.geometry=surface.geometry
          layer.matrix.copy(surface.matrixWorld)
          layer.matrixWorldNeedsUpdate=true
          layer.material.uniforms.shade.value.set(model.color)
        }
        const indices=surface.geometry.index?.count??surface.geometry.attributes.position.count
        shell.halo.visible=indices<15000
        const wiggle=.5+.5*Math.sin(time*4.2)
        shell.rim.material.uniforms.strength.value=.72+wiggle*.20
        shell.halo.material.uniforms.strength.value=.17+wiggle*.095
        used++
      }
    }
    for(let i=used;i<this.outline.length;i++)this.outline[i].rim.visible=this.outline[i].halo.visible=false
  }

  dispose(){
    for(const {rim,halo} of this.outline){rim.material.dispose();halo.material.dispose()}
    this.glow.removeFromParent()
    this.glow.clear()
  }
}
