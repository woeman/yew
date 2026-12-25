// Yew • the finish on the picture: deeper shadows, warm highlights over cool darks, and low sun catching the
// edges of armour. It is written into the shaders the field already uses, so it costs no extra pass.
import * as T from '../three.module.min.js';

// Call before any material is compiled.
export function setGrade(renderer) {
  const C = T.ShaderChunk, plain = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(plain, `
    vec3 CustomToneMapping( vec3 color ) {
      vec3 c=ACESFilmicToneMapping(color);
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=max(vec3(0.),mix(vec3(l),c,1.12));
      c=c*mix(vec3(.90,.97,1.12),vec3(1.06,1.005,.91),smoothstep(.02,.42,l));
      vec3 s=sqrt(c);                                       // contrast is judged by eye, so near to how it will be shown
      s=mix(s,s*s*(3.-2.*s),.42);
      return clamp(s*s*1.10,0.,1.);
    }`);
  renderer.toneMapping = C.tonemapping_pars_fragment.includes('smoothstep(.02,.42,l)') ? T.CustomToneMapping : T.ACESFilmicToneMapping;
  // Men, horses and stakes: the sun stands low behind the French and lights the rim of everything before it.
  C.opaque_fragment = `
    #if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
      { float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float side=clamp(dot(normal,directionalLights[0].direction)+.35,0.,1.);
        outgoingLight+=directionalLights[0].color*(.03+.5*diffuseColor.rgb)*edge*edge*edge*side*.55; }
    #endif
  ` + C.opaque_fragment;
  // Mist is light like any other and must go through the same finish as the ground, or far-off men stand out dark against it.
  // (three hands the mist's colour over ready for the screen, so it is turned back into light first.)
  C.fog_fragment = C.fog_fragment.replace(/fogColor/g, 'pow( fogColor, vec3( 2.2 ) )');
  for (const lib of Object.values(T.ShaderLib)) if (lib.fragmentShader.includes('#include <fog_fragment>')) {
    lib.fragmentShader = lib.fragmentShader.replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '#include <fog_fragment>\n#include <tonemapping_fragment>');
  }
}
