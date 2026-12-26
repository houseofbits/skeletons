import CameraConfigTypes from '@src/types/CameraConfigTypes';
import CameraTransitionTime from '@src/helpers/CameraTransitionTime';
import ViewerCat from '@/src/components/Animations/ViewerCat.vue';

export default {
    id: 'jackal_1',
    cameraConfig: {
        [CameraConfigTypes.CAMERA_ICON_RECT]: {
            position: { x: -8.564473504694854, y: 30.389196810644602, z: -11.080561028224164 },
            target: { x: -6.506547403979204, y: 17.283864186143497, z: 3.9887214304778085 },
            transitionTime: CameraTransitionTime.ICON_RESIZE,
        },
        [CameraConfigTypes.CAMERA_ICON_VERT]: {
            position: { x: -30.673031892758637, y: 40.85185514356065, z: -16.07983736573522 },
            target: { x: -6.98602746727867, y: 14.43307608176048, z: 3.9539255058578076 },
            transitionTime: CameraTransitionTime.ICON_RESIZE,
        },
        [CameraConfigTypes.CAMERA_ICON_HORIZ]: {
            position: { x: -4.281219868220525, y: 33.77337301710993, z: -16.59267180563055 },
            target: { x: -1.1771791516370185, y: 16.880006600135697, z: 2.7653283248277862 },
            transitionTime: CameraTransitionTime.ICON_RESIZE,
        },
        [CameraConfigTypes.CAMERA_FULL]: {
            position: { x: -6.463938584118981, y: 45.827994985611035, z: -49.11583208843136 },
            target: { x: -7.296985242934663, y: 15.479766859571436, z: -2.8365292701074845 },
            transitionTime: CameraTransitionTime.ICON_TO_FULLSCREEN,
        },
    },
    hilightedBones: [
        {
            name: 'p-spine1',
            text: 'jackal.spine1',
            meshes: ['spine1'],
        },
        {
            name: 'p-spine2',
            text: 'jackal.spine2',
            meshes: ['spine2'],
        },
        {
            name: 'p-spine3',
            text: 'jackal.spine3',
            meshes: ['spine3'],
        },
        {
            name: 'p-spine4',
            text: 'jackal.spine4',
            meshes: ['spine4'],
        },
        {
            name: 'p-spine5',
            text: 'jackal.spine5',
            meshes: ['spine5'],
        },
    ],
    animationComponent: ViewerCat,
    animationAssets: ['catScene', 'catFall'],
    animationTitle: 'jackal.spine_animation_title',    
    animationPlaceholderUrl: '/img/cat-animation-thumb.png',
    activePoints: [
        {
            name: '1',
            translationKey: 'jackal.activePoints.spine1',
            modelNodeName: 'p-spine1',
        },
        {
            name: '2',
            translationKey: 'jackal.activePoints.spine2',
            modelNodeName: 'p-spine2',
        },        
    ],
} as const;