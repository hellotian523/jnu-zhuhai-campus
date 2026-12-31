import maps from '../evidence/maps.json' with {type:'json'}
import landmarks from '../evidence/landmarks.json' with {type:'json'}
import blocks from '../evidence/blocks.json' with {type:'json'}
import extension from '../evidence/extension.json' with {type:'json'}
export const sources=[...maps,...landmarks,...blocks,...extension]
