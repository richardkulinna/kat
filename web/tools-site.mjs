import { portalApps, planningCaptures } from './portal-apps.mjs';

const canonical = 'https://tools.kulinna.art';
const updateRoot = '/toolkit/updates/';
const assetRoot = '/assets/tools-portal/';
const previewRoot = '/toolkit/vorschau/';
const releaseVersion = /^(\d{1,5}\.\d{1,5}\.\d{1,5})$/;
const productIcon = {
  "comment": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"chat\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M4.08 14.28Q2.27 4.34 7.69 4.34Q13.11 3.44 18.53 4.34Q21.24 5.25 20.34 13.38Q20.34 16.99 15.82 16.99Q13.605 17.172 11.3 16.99Q8.802 19.001 5.88 20.61Q5.69 18.395 5.88 16.09Q4.08 16.09 4.08 14.28Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "play": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"play\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M5.87 3.5Q9.66 4.91 12.803 7.454Q16.075 10.102 20.02 11.57Q16.599 14.472 12.444 16.164Q8.532 17.757 5.31 20.49Q6.125 16.392 5.582 12.25Q5.004 7.851 5.87 3.5Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "pause": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"pause\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M6.68 3.5Q7.333 7.667 6.68 11.835Q6.001 16.172 6.68 20.51M17.32 3.5Q16.613 7.88 17.32 12.26Q17.986 16.385 17.32 20.51\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "rewind": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"skip-back\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M19.71 4.05Q16.467 5.517 13.864 7.946Q11.156 10.473 7.78 12Q11.199 13.526 13.924 16.094Q16.49 18.513 19.71 19.95Q20.378 16.094 19.71 12.239Q19.001 8.144 19.71 4.05ZM3.8 4.05Q4.495 8.144 3.8 12.238Q3.146 16.094 3.8 19.95\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "team": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"group\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M12.68 7.52C12.81 11.68 6.36 12.04 6.23 7.52C6.1 3.36 12.55 3 12.68 7.52ZM3.51 19.4C3.51 10.91 15.4 10.91 15.4 19.4Q12.517 19.899 9.633 19.4Q6.572 18.87 3.51 19.4ZM15.4 4.97C20.49 4.12 20.49 10.91 16.25 10.91M16.25 13.46Q20.49 13.46 20.49 18.55\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "flow": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"network\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M6.97 18.07C7.04 20.26 3.64 20.45 3.57 18.07C3.5 15.88 6.9 15.69 6.97 18.07ZM12.91 10.43C12.98 12.62 9.58 12.81 9.51 10.43C9.44 8.24 12.84 8.05 12.91 10.43ZM20.55 6.19C20.62 8.38 17.22 8.57 17.15 6.19C17.08 4 20.48 3.81 20.55 6.19ZM6.29 16.71Q8.408 14.46 10.2 11.79M12.91 10.43C13.65 10.2 14.64 10.6 15.46 10.43Q16.827 9.169 18 7.63\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "forms": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"list\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.09 5.56L3.75 5.46M7.84 5.46Q10.69 4.99 13.54 5.27T20.19 4.89M3.37 11.92L4.04 11.92M8.03 12.11C11.64 12.68 16.39 11.35 20.38 11.83M3.09 19.05L3.85 18.95M7.84 19.05Q10.69 18.57 13.54 18.76T20.19 18.57\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "boards": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"grid\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M4.06 4.99Q4.06 4.12 4.93 4.12Q7.55 4.3 9.3 3.94Q10.18 3.94 10.0 4.99L10.18 9.37Q10.18 10.24 9.3 10.24Q6.68 9.98 4.93 10.24Q4.06 10.24 4.06 9.37Z M13.68 4.99Q13.68 4.12 14.55 4.12L18.92 3.94Q19.8 4.12 19.8 4.99L19.98 9.37Q19.8 10.24 18.92 10.24L14.55 10.24Q13.68 10.24 13.68 9.37Z M4.06 14.61Q4.06 13.74 4.93 13.74L9.3 13.56Q10.18 13.74 10.18 14.61L10.18 18.99Q10.18 19.86 9.3 19.86L4.93 20.13Q4.06 19.86 4.06 18.99Z M13.68 14.61Q13.68 13.74 14.55 13.74L18.92 13.92Q19.8 13.74 19.8 14.61L19.8 18.99Q19.8 19.86 18.92 19.86L14.55 19.86Q13.68 19.86 13.68 18.99Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "notes": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"file\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M5.92 3.69Q7.721 3.394 9.521 3.69Q11.396 3.998 13.27 3.69Q15.452 6.305 18.16 8.59Q18.64 11.359 18.16 14.129Q17.651 17.069 18.16 20.01Q15.039 19.506 11.918 20.01Q8.919 20.494 5.92 20.01Q5.267 16.012 5.92 12.013Q6.599 7.852 5.92 3.69ZM13.27 3.69Q13.056 6.091 13.27 8.59Q15.666 8.385 18.16 8.59M9.19 12.67Q11.988 12.43 14.9 12.67M9.19 15.93Q11.189 16.098 13.27 15.93\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "add": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"plus\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.95 12.38Q7.66 11.78 11.12 12.03T20.04 11.78M12.25 3.89C11.38 9.44 12.77 14.63 11.82 20.08\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "search": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"search\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M11.18 3.58 C7.36 3.3 4.3 5.81 3.83 8.5 Q3.18 11.29 4.39 13.52 C5.5 16.12 8.85 17.05 11.83 16.4 Q15.36 15.75 16.47 11.94 C17.68 7.67 15.36 3.95 11.18 3.58Z M14.61 15.01 Q15.92 15.75 17.12 17.52 T20.75 20.77\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "clear": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"close\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M4.69 5.61 Q6.11 6.32 8.54 9.15 C10.57 11.59 12.19 11.79 14.51 14.83 Q16.44 17.36 19.48 19.09 M18.37 4.2 Q17.45 6.02 15.13 7.94 C12.29 10.27 10.87 13.31 8.13 15.54 Q6.21 17.06 5.19 19.7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "browser": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"globe\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M20.4 12C20.74 22.84 3.93 23.76 3.59 12C3.25 1.16 20.06 0.24 20.4 12ZM12 3.6C6.69 6.69 6.69 17.31 12 20.4C17.31 17.31 17.31 6.69 12 3.6ZM3.6 12Q7.674 11.32 11.748 12Q16.074 12.722 20.4 12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "download": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"download\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M12.6 2.59 Q11.95 5.3 12.23 7.64 T11.76 14.27 M6.71 10.16 Q8.4 11.0 9.42 12.41 T11.76 14.27 Q13.35 12.12 14.56 11.38 T17.18 8.76 M3.54 14.84 C4.19 16.61 2.79 20.16 6.06 19.79 Q9.52 19.32 12.23 19.7 T18.58 19.23 C21.29 19.04 19.71 16.33 20.36 13.9\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "account": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"user\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M16.04 7.67c0.17 5.22 -7.92 5.66 -8.08 0c-0.17 -5.22 7.92 -5.66 8.08 0ZM3.74 20.53C3.74 11.35 20.26 11.35 20.26 20.53\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "arrow": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"arrow-right\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M2.79 12.84 Q4.29 12.37 6.53 12.56 T11.11 12.18 C13.64 11.62 15.88 12.28 20.08 11.44 M12.33 5.18 Q14.57 6.58 15.97 8.07 T20.08 11.44 Q17.47 13.12 15.97 15.08 T12.98 18.82\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "previous": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"chevron-left\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M16.18 3.48Q14.438 5.908 12.01 7.65Q9.483 9.463 7.67 11.99Q9.49 14.55 12.053 16.367Q14.466 18.079 16.18 20.49\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "next": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"chevron-right\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M7.82 3.48Q9.562 5.908 11.99 7.65Q14.517 9.463 16.33 11.99Q14.51 14.55 11.947 16.367Q9.534 18.079 7.82 20.49\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "expand": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"expand\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.54 9.25Q3.82 6.42 3.54 3.58Q6.37 3.87 9.2 3.39M14.87 3.58Q17.7 3.21 20.54 3.58L20.35 9.25M3.54 14.92Q3.26 17.75 3.54 20.58L9.2 20.4M14.87 20.58L20.54 20.4Q20.26 17.75 20.54 14.92\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "shrink": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"collapse\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.51 9.17Q6.283 8.942 9.17 9.17Q9.417 6.397 9.17 3.51M14.83 3.51Q14.583 6.283 14.83 9.17Q17.608 8.932 20.5 9.17M3.51 14.84Q6.283 14.602 9.17 14.84Q8.937 17.613 9.17 20.5M14.83 20.5Q15.063 17.727 14.83 14.84Q17.608 14.611 20.5 14.84\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "external": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"external-link\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M11.19 4.71Q9.419 5.002 7.647 4.71Q5.804 4.407 3.96 4.71Q3.289 8.665 3.96 12.62Q4.592 16.345 3.96 20.07Q7.685 19.425 11.41 20.07Q15.365 20.755 19.32 20.07Q19.618 18.226 19.32 16.383Q19.034 14.611 19.32 12.84M10.29 13.75Q13.284 11.625 15.409 8.631Q17.411 5.812 20.23 3.81M13.9 3.81Q17.002 3.544 20.23 3.81Q19.97 6.907 20.23 10.13\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "file": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"file\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M5.92 3.69Q7.721 3.394 9.521 3.69Q11.396 3.998 13.27 3.69Q15.452 6.305 18.16 8.59Q18.64 11.359 18.16 14.129Q17.651 17.069 18.16 20.01Q15.039 19.506 11.918 20.01Q8.919 20.494 5.92 20.01Q5.267 16.012 5.92 12.013Q6.599 7.852 5.92 3.69ZM13.27 3.69Q13.056 6.091 13.27 8.59Q15.666 8.385 18.16 8.59M9.19 12.67Q11.988 12.43 14.9 12.67M9.19 15.93Q11.189 16.098 13.27 15.93\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "colors": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"brush\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M9.49 13.76C12.12 8.5 18.24 2.38 19.99 4.13C21.74 5.88 15.62 12.88 12.12 15.51ZM9.49 13.76C5.11 12.88 6.86 19.01 3.36 19.01Q12.99 21.63 12.12 15.51\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "type": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"type\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M4.32 8.39Q4.165 6.508 4.32 4.55Q8.275 5.221 12.23 4.55Q15.955 3.918 19.68 4.55Q19.841 6.432 19.68 8.39M12 4.55Q11.293 8.752 12 12.955Q12.666 16.912 12 20.87M8.16 20.87Q10.022 20.547 11.885 20.87Q13.862 21.213 15.84 20.87\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "write": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"edit\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.52 20.47Q4.214 17.73 4.47 14.8Q6.89 11.391 10.3 8.97Q13.511 6.691 15.79 3.48Q17.905 5.991 20.51 8.2Q18.089 11.553 14.737 13.973Q11.516 16.299 9.19 19.52Q6.373 19.757 3.52 20.47ZM12.96 6.31Q15.479 8.417 17.68 11.03\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "enter": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"login\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M12.72 3.79Q15.856 4.048 19.12 3.79Q19.827 8.023 19.12 12.257Q18.454 16.243 19.12 20.23Q15.984 19.961 12.72 20.23M2.68 12.01Q5.737 11.492 8.793 12.01Q11.672 12.498 14.55 12.01M9.98 7.44Q12.027 9.871 14.55 12.01Q12.499 14.437 9.98 16.58\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "grid": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"grid\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M4.06 4.99Q4.06 4.12 4.93 4.12Q7.55 4.3 9.3 3.94Q10.18 3.94 10.0 4.99L10.18 9.37Q10.18 10.24 9.3 10.24Q6.68 9.98 4.93 10.24Q4.06 10.24 4.06 9.37Z M13.68 4.99Q13.68 4.12 14.55 4.12L18.92 3.94Q19.8 4.12 19.8 4.99L19.98 9.37Q19.8 10.24 18.92 10.24L14.55 10.24Q13.68 10.24 13.68 9.37Z M4.06 14.61Q4.06 13.74 4.93 13.74L9.3 13.56Q10.18 13.74 10.18 14.61L10.18 18.99Q10.18 19.86 9.3 19.86L4.93 20.13Q4.06 19.86 4.06 18.99Z M13.68 14.61Q13.68 13.74 14.55 13.74L18.92 13.92Q19.8 13.74 19.8 14.61L19.8 18.99Q19.8 19.86 18.92 19.86L14.55 19.86Q13.68 19.86 13.68 18.99Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "reset": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"reset\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.87 10.35Q5.1 4.65 10.23 3.88C15.94 2.55 21.07 6.55 20.69 12.34C20.5 17.95 15.94 21.65 10.42 20.61Q5.96 19.85 4.34 15.1M3.58 4.46Q3.3 7.5 3.87 10.35Q6.72 9.97 9.47 10.16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "sun": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"sun\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M16.31 11.74C16.66 17.5 8.15 18.02 7.72 12.43C7.29 6.67 15.97 5.99 16.31 11.74ZM12.02 3.41L11.85 5.13M18.03 5.56L16.83 6.93M20.61 12.0L18.89 12.08M18.03 18.02L16.74 16.89M12.19 20.59L12.02 18.87M6.0 18.27L7.29 16.98M3.43 12.08L5.15 12.0M5.66 5.99L7.13 7.28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "moon": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"moon\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M11.83 3.1 C8.98 3.92 6.04 4.76 4.57 8.34 Q3.1 11.47 4.57 15.14 C5.58 18.08 8.79 20.84 12.75 20.2 Q17.99 19.92 20.83 13.58 C18.08 14.68 15.96 14.87 13.49 13.03 Q10.63 11.1 10.54 8.61 Q10.09 6.6 11.83 3.1Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "print": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"print\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M7 8.38Q7.168 6.342 7 4.22Q9.572 3.784 12.145 4.22Q14.567 4.631 16.99 4.22Q16.815 6.258 16.99 8.38M7 15.87Q5.373 16.015 3.68 15.87Q3.995 14.054 3.68 12.237Q3.346 10.309 3.68 8.38Q7.923 7.714 12.166 8.38Q16.243 9.02 20.32 8.38Q20.018 10.215 20.32 12.05Q20.634 13.96 20.32 15.87Q18.688 16.015 16.99 15.87M7 12.55Q9.423 12.97 11.845 12.55Q14.418 12.104 16.99 12.55Q17.298 14.457 16.99 16.365Q16.694 18.197 16.99 20.03Q14.542 19.627 12.095 20.03Q9.547 20.449 7 20.03Q6.673 18.104 7 16.178Q7.308 14.364 7 12.55Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "minus": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"minus\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.41 12.3Q7.42 11.47 11.54 11.93T20.6 11.66\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "check": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"check\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.11 12.75 Q4.8 13.25 6.3 15.43 T9.68 18.81 C11.17 15.33 13.36 14.34 15.25 10.96 Q16.64 8.17 20.81 4.69\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "eye-off": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"eye-off\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M4.4 4.37Q8.605 7.652 11.887 11.857Q15.303 16.234 19.68 19.65M9.49 6.07Q16.28 4.37 20.52 12.01L17.98 14.56M6.09 8.62Q4.703 10.174 3.55 12.01Q7.79 18.8 14.58 17.95M10.34 10.31Q8.64 14.56 13.73 13.71\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "eye": "<svg aria-hidden=\"true\" focusable=\"false\" data-handstrich=\"eye\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path d=\"M3.51 12Q12 -0.73 20.49 12Q12 24.73 3.51 12ZM14.55 12c0.1 3.29 -4.99 3.57 -5.09 0c-0.1 -3.29 4.99 -3.57 5.09 0Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"
};

function icon(name) {
  return productIcon[name];
}

function link(href, label, symbol, kind = 'quiet', extra = '') {
  return `<a class="portal-link portal-link--${kind}" data-cursor-link href="${href}"${extra}>${icon(symbol)}<span>${label}</span></a>`;
}

const titles = {
  home: ['Kulinna Tools', 'Kulinna Toolkit im Browser oder unter Windows nutzen. Entdecke Colors, Typostudio und Rasterstudio.'],
  updates: ['Downloads · Kulinna Tools', 'Aktuelle Kulinna-Toolkit-Version für Windows und als eigenständige HTML-Datei herunterladen.'],
};

function page(request, key, content, assetRevision, status = 200, preview = false) {
  const [title, description] = titles[key];
  const staticQuery = assetRevision ? '?v=' + assetRevision : '';
  const aboveFold = key === 'home' ? ' aria-current="page"' : '';
  const downloads = key === 'updates' ? ' aria-current="page"' : '';
  const html = `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}${key === 'home' ? '/' : updateRoot}">
  <title>${title}</title>
  <link rel="icon" type="image/svg+xml" href="${assetRoot}toolkit-logo.svg">
  <link rel="stylesheet" href="${assetRoot}portal.css${staticQuery}">
  <script type="module" src="${assetRoot}motion.mjs${staticQuery}"></script>
</head>
<body>
  <a class="portal-skip" href="#content">Zum Inhalt</a>
  <header class="portal-header">
    <div class="portal-width portal-topbar">
      <a class="portal-brand" href="/"${aboveFold}>Kulinna Toolkit</a>
      <nav aria-label="Hauptnavigation">
        ${key === 'home' ? link('#marke', 'Markenprofil', 'colors', 'nav', ' data-brand-nav hidden') : ''}
        ${link(updateRoot, 'Downloads', 'download', 'nav', downloads)}
        ${key === 'home' ? link(preview ? '#vorschau' : '/toolkit/studio/', 'Ausprobieren', 'write', 'nav', ' data-portal-demo-nav') : ''}
        ${link('/konto/', 'Konto', 'account', 'nav')}
      </nav>
    </div>
  </header>
  <main class="portal-width" id="content" tabindex="-1">${content}</main>
  <footer class="portal-width portal-footer">
    <a href="https://kulinna.art"><span class="portal-domain">kulinna<span>.art</span></span>${icon('external')}</a>
  </footer>
</body>
</html>`;
  return result(request, html, 'text/html; charset=utf-8', status, 'no-store');
}

function result(request, body, type, status = 200, cache = 'public, max-age=3600') {
  return new Response(request.method === 'HEAD' ? null : body, {
    status,
    headers: {
      'content-type': type,
      'cache-control': cache,
      'content-security-policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
      'referrer-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    },
  });
}

function toolkitAsset(version, name) {
  return `${updateRoot}v${version}/${name}`;
}

function launchLink(compact = false) {
  return link('/toolkit/studio/', compact ? 'Öffnen' : 'Im Browser öffnen', 'browser', 'launch',
    compact ? ' aria-label="Öffnen im Browser"' : '');
}

function windowsLink(version, kind = 'secondary', compact = false) {
  const title = 'Windows-Setup ' + version;
  const label = compact ? 'Herunterladen' : title;
  const context = compact ? ` aria-label="Herunterladen · ${title}" title="${title}"` : '';
  if(['0.84.0','0.85.0','0.86.0','0.87.0','0.88.0','0.89.0','0.89.1','0.90.0','0.91.0','0.92.0','0.93.0','0.94.0','0.95.0','0.96.0','0.97.0','0.98.0','0.99.0','0.100.0','0.101.0','0.102.0','0.103.0','0.104.0'].includes(version)) {
    return link(toolkitAsset(version,'Kulinna%20Toolkit%20Setup.exe'), label, 'download', kind,
      ' download="Kulinna Toolkit Setup.exe"' + context);
  }
  return link(toolkitAsset(version, `Kulinna-Toolkit-${version}-Setup-win-x64.exe`), label, 'download', kind, context);
}

function supportsToolkitPreview(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major, minor] = version.split('.').map(Number);
  return major > 0 || minor >= 53;
}

function supportsOriginalPreview(version) {
  const [major, minor] = version.split('.').map(Number);
  return major > 0 || minor >= 55;
}

function supportsGallery(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 72;
}

// Each original illustration has four transparent planes. The static cover uses
// the same artwork as the player, with no external fonts, scripts or images.
const galleryScenes = {
  abendfahrt: {
    title:'Abendfahrt', app:'Motion', area:'motion', technique:'Parallaxe',
    description:'Ein Segelboot kreuzt vor der Küste. Die nahen Felsen bewegen sich schneller als die Berge am Horizont.',
    artwork:()=>[
      `<rect width="1200" height="675" fill="#ffbc82"/>
       <circle cx="850" cy="248" r="152" fill="#fff3c7"/>
       <path fill="#ed845a" d="M0 278 170 187 238 206 410 139 566 251 685 238 845 288 1043 174 1200 240V450H0Z"/>
       <path fill="#3e777a" d="M0 195 173 266 285 244 444 316 535 301 681 365 945 334 1136 225 1200 247V450H0Z"/>
       <rect y="380" width="1200" height="295" fill="#128080"/>
       <path stroke="#ffdfa1" stroke-width="6" stroke-linecap="round" d="M738 393h224m-190 20h161m-204 24h129m-51 26h119m-138 31h58m-4 36h71"/>
       <g fill="#132f40"><text x="66" y="97" font-family="Georgia,serif" font-size="82">Abendfahrt</text>
       <text x="71" y="137" font-size="20" letter-spacing="6">FJORD  /  20.48 UHR</text></g>`,
      `<path fill="#1b515f" d="M0 261 117 285 208 325 279 339 469 416H0ZM1200 247 1134 270 1097 314 1028 331 945 393H1200Z"/>
       <path fill="none" stroke="#173540" stroke-linecap="round" stroke-width="4" d="M613 92q14 -3 25 11q6 -15 23 -18M703 137q12 -1 19 9q6 -13 18 -15"/>`,
      `<path fill="#fff4d1" d="M415 262 415 462 302 462Z"/>
       <path fill="#ff633b" d="M427 305 516 461 427 461Z"/>
       <path fill="#102f43" d="M279 474H535L503 503H315Z"/>
       <path stroke="#102f43" stroke-width="5" d="M421 255v222"/>
       <path fill="#e43725" d="M420 255h-52l52 24Z"/>
       <path fill="none" stroke="#7edac7" stroke-width="5" d="M226 511h244m-283 10h117m35 11h81"/>`,
      `<path fill="#102f43" d="M0 466 103 502 146 570 274 575 365 631 501 675H0ZM1200 427 1091 502 1052 559 950 570 920 601 784 647 711 675H1200Z"/>
       <path fill="#ffb267" d="M0 466 103 502 146 570 129 563 96 509ZM1200 427 1091 502 1052 559 1112 507Z"/>`,
    ],
  },
  takt: {
    title:'Takt', app:'Motion', area:'motion', technique:'Rhythmus',
    description:'Zwei Kränze drehen sich gegenläufig. Der Schriftzug setzt mit jedem Schlag einen neuen Akzent.',
    artwork:()=>[
      `<rect width="1200" height="675" fill="#171943"/>
       <text x="58" y="76" font-size="23" letter-spacing="6" fill="#f3f0d7">STUDIO  /  120 BPM</text>
       <path stroke="#f3f0d7" stroke-width="3" d="M73 582v44m-22-22h44m1032-555v44m-22-22h44"/>`,
      '<g fill="#ff614f">'+Array.from({length:24},(_,i)=>`<rect x="577" y="34" width="46" height="${i%3===0?125:72}" rx="23" transform="rotate(${i*15} 600 338)"/>`).join('')+'</g>',
      '<g stroke="#c7fd59" stroke-width="13" stroke-linecap="round">'+Array.from({length:36},(_,i)=>`<path d="M600 132v${i%4===0?52:24}" transform="rotate(${i*10} 600 338)"/>`).join('')+'</g>',
      `<text x="600" y="395" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="160" fill="#fff5df" stroke="#171943" stroke-width="14" paint-order="stroke">TAKT</text>`,
    ],
  },
  lageplan: {
    title:'Lageplan', app:'Present', area:'slides', technique:'Räumlicher Zoom',
    description:'Die Folie führt vom Stadtteil bis zur Bühne am Fluss. Der Ortsname bleibt beim Zoomen lesbar.',
    artwork:()=>[
      `<rect width="1200" height="675" fill="#eae1c9"/>
       <g transform="rotate(-16 600 338)">${Array.from({length:70},(_,i)=>`<rect x="${(i%10)*150-130}" y="${Math.floor(i/10)*130-110}" width="129" height="108" rx="8" fill="${i%7===0?'#99b992':'#d1bda7'}"/>`).join('')}</g>
       <path fill="none" stroke="#568fa7" stroke-width="130" d="M-50 150Q320 666 703 466T1260 248"/>
       <path fill="none" stroke="#f9f4e3" stroke-width="31" d="M0 552 1200 72M320 0 515 675M965 0 717 675"/>
       <path fill="#355b49" d="M667 207 790 162 849 299 714 347Z"/>`,
      `<path d="M204 453 423 365 389 254 645 154 730 273" fill="none" stroke="#ad2033" stroke-width="10" stroke-dasharray="16 9"/>
       <circle cx="204" cy="453" r="16" fill="#ad2033"/>`,
      `<circle cx="730" cy="273" r="34" fill="#b01a3c" stroke="#fff9ed" stroke-width="6"/><path d="m721 254 27 19-27 19z" fill="#fff9ed"/>`,
      `<path fill="#1b303a" d="M0 499H522V675H0Z"/>
       <text x="42" y="557" letter-spacing="6" font-size="21" fill="#f9e38c">STADTFEST  /  BÜHNE 2</text>
       <text x="40" y="635" font-size="69" font-weight="700" fill="#fff9ed">Am Fluss</text>`,
    ],
  },
};

function galleryAsset(request, file) {
  const match = /^([a-z]+)(-ebenen)?\.svg$/.exec(file);
  if (!match || !Object.hasOwn(galleryScenes,match[1])) return result(request,null,'text/plain',404);
  const scene = galleryScenes[match[1]];
  const layers = scene.artwork();
  const height = match[2] ? 675*layers.length : 675;
  const content = layers.map((layer,index)=>`<svg y="${match[2]?index*675:0}" width="1200" height="675" overflow="hidden">${layer}</svg>`).join('');
  return result(request,`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}" font-family="Arial,sans-serif"><title>${scene.title}</title>${content}</svg>`,'image/svg+xml; charset=utf-8');
}

function animationGallery(revision) {
  const folder = assetRoot+'galerie/';
  const query = revision ? '?v='+revision : '';
  const choices = Object.entries(galleryScenes).map(([id,scene],index)=>`
    <a href="${folder}${id}.svg${query}" data-scene="${id}" data-media="${folder}${id}-ebenen.svg${query}"
      data-description="${scene.description}" data-area="${scene.area}" data-app="${scene.app}" ${index?'':'aria-current="true"'}>
      ${icon('play')}<span><strong>${scene.title}</strong>${scene.app} · ${scene.technique}</span>
    </a>`).join('');
  return `<section class="portal-gallery" id="animationen" aria-labelledby="gallery-title">
    <h2 id="gallery-title">Animationsgalerie</h2>
    <div class="portal-gallery-layout">
      <div>
        <nav aria-label="Animation auswählen">${choices}</nav>
        <p data-scene-text>${galleryScenes.abendfahrt.description}</p>
        ${link('/toolkit/studio/#app=motion&amp;editor=1','Motion öffnen','external','secondary',' data-scene-editor')}
      </div>
      <div>
        <div class="portal-stage">
          <img width="1200" height="675" loading="lazy" decoding="async" src="${folder}abendfahrt.svg${query}" alt="${galleryScenes.abendfahrt.description}">
          <canvas width="1200" height="675" role="img" hidden></canvas>
        </div>
        <div class="portal-player" hidden>
          <div class="portal-timeline">
            <input type="range" min="0" max="6000" step="50" value="0" aria-label="Zeitposition">
            <span data-clock>0,0 / 6,0 s</span>
          </div>
          <div class="portal-playback">
            <button type="button" class="portal-link portal-link--launch" data-play>
              ${icon('play')}${icon('pause')}<span>Abspielen</span>
            </button>
            <button type="button" class="portal-link" data-rewind aria-label="Zum Anfang" title="Zum Anfang">${icon('rewind')}</button>
            <label>Tempo<select aria-label="Tempo"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option><option value="2">2×</option></select></label>
            <label><input type="checkbox" data-stills> Nur Standbilder</label>
          </div>
          <p role="status"></p>
        </div>
      </div>
    </div>
  </section>`;
}

function supportsResearch(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 71;
}

// Bibliographic data checked against the DOI records. Only metadata is distributed.
const researchPapers = [
  {
    authors:['Roediger, Henry L., III','Karpicke, Jeffrey D.'], year:2006,
    title:'Test-Enhanced Learning: Taking Memory Tests Improves Long-Term Retention',
    journal:'Psychological Science', volume:17, issue:3, pages:[249,255], doi:'10.1111/j.1467-9280.2006.01693.x',
    short:'Roediger &amp; Karpicke, 2006',
    finding:'In einem Versuch erinnerten sich Studierende nach einer Woche an mehr Textinhalte, wenn sie das Gelesene zuvor aus dem Gedächtnis abgerufen hatten, statt es erneut zu lesen',
  },
  {
    authors:['Karpicke, Jeffrey D.','Blunt, Janell R.'], year:2011,
    title:'Retrieval Practice Produces More Learning than Elaborative Studying with Concept Mapping',
    journal:'Science', volume:331, issue:6018, pages:[772,775], doi:'10.1126/science.1199327',
    short:'Karpicke &amp; Blunt, 2011',
    finding:'Beim Lernen naturwissenschaftlicher Texte erzielten Studierende nach Abrufübungen bessere Testergebnisse als nach dem Erstellen von Begriffsnetzen',
  },
  {
    authors:['Dunlosky, John','Rawson, Katherine A.','Marsh, Elizabeth J.','Nathan, Mitchell J.','Willingham, Daniel T.'], year:2013,
    title:'Improving Students’ Learning With Effective Learning Techniques: Promising Directions From Cognitive and Educational Psychology',
    journal:'Psychological Science in the Public Interest', volume:14, issue:1, pages:[4,58], doi:'10.1177/1529100612453266',
    short:'Dunlosky et al., 2013',
    finding:'Eine Übersichtsarbeit zu zehn Lerntechniken bewertet Übungstests und zeitlich verteiltes Lernen als besonders nützlich',
  },
];

function researchLibrary(request, papers=researchPapers) {
  const ris = papers.map(paper => [
    'TY  - JOUR', ...paper.authors.map(author=>'AU  - '+author),
    'TI  - '+paper.title, 'PY  - '+paper.year, 'JO  - '+paper.journal,
    'VL  - '+paper.volume, 'IS  - '+paper.issue, 'SP  - '+paper.pages[0], 'EP  - '+paper.pages[1],
    'DO  - '+paper.doi, 'UR  - https://doi.org/'+paper.doi, 'ER  - ', '',
  ].join('\r\n')).join('\r\n');
  const response = result(request, ris, 'application/x-research-info-systems; charset=utf-8');
  response.headers.set('content-disposition','attachment; filename="Lernforschung.ris"');
  return response;
}

function researchGuide() {
  const references = link('/toolkit/studio/#app=references','References öffnen','external','secondary',' target="_blank" rel="noopener"');
  const write = link('/toolkit/studio/#app=writer&amp;editor=1','Write öffnen','write','secondary',' target="_blank" rel="noopener"');
  const download = link(assetRoot+'Lernforschung.ris','Beispielbibliothek herunterladen (.ris)','download','launch',' data-library');
  const steps = [
    ['Literatur auswählen', `
      <p>Was hilft beim Lernen mehr, erneutes Lesen oder ein Selbsttest? Zwei Forschungsartikel und eine Übersichtsarbeit liefern Ansatzpunkte für deine Hausarbeit.</p>
      <ol class="portal-papers">${researchPapers.map(paper=>`<li>
        <a href="https://doi.org/${paper.doi}" target="_blank" rel="noopener noreferrer">${paper.title}${icon('external')}</a>
        <small>${paper.short} · ${paper.journal}, ${paper.volume}(${paper.issue}), S. ${paper.pages.join('–')}</small>
      </li>`).join('')}</ol>
      ${download}
      <p>Die RIS-Datei enthält die Angaben zu allen drei Artikeln. Die Volltexte findest du über die Titel, je nach Zugang zum Verlag.</p>`],
    ['Quellen importieren', `
      <p>Öffne in References die „Bibliothek“ und wähle „Importieren…“. Lade die Datei <strong>Lernforschung.ris</strong>. Vergleiche Titel, Namen, Jahr und DOI mit den Originalen.</p>
      <p>Unter „Quellen prüfen“ findest du mögliche Dubletten und gespeicherte Rückzugshinweise. Mit „DOI an Crossref senden“ fragst du zusätzlich den DOI-Status online ab. Auch wenn kein Hinweis erscheint, prüfe die Veröffentlichung beim Verlag.</p>
      <h4>Eigene Webseiten erfassen</h4>
      <p>Wähle in „Quellen prüfen“ die Funktion „Browser-Erweiterung laden“. Entpacke die ZIP-Datei und wähle in den Erweiterungen deines Chromium-Browsers im Entwicklermodus „Entpackte Erweiterung laden“. Klicke auf die Erweiterung, prüfe die Angaben zur aktiven Seite und speichere sie als RIS-Datei für den Import.</p>
      ${references}`],
    ['Eine Aussage belegen', `
      <p>Wähle einen Artikel für den Beispielabsatz. Die Formulierung gibt den Befund sinngemäß wieder. Prüfe sie am Original, bevor du sie in deiner Arbeit verwendest.</p>
      <label data-paper-picker hidden>Quelle für den Absatz<select>${researchPapers.map((paper,i)=>`<option value="${i}">${paper.short}</option>`).join('')}</select></label>
      <div aria-live="polite">${researchPapers.map((paper,i)=>`<p class="portal-paraphrase"${i?' hidden':''}>${paper.finding} <strong>(${paper.short})</strong>.</p>`).join('')}</div>
      <p>Schreibe in Write deinen eigenen Absatz. Setze den Cursor vor den Schlusspunkt. Wähle unter „Referenzen“ den Zitierstil „APA 7“ und dann „Quelle zitieren…“. Suche nach dem Titel und füge den Beleg ein.</p>
      ${write}`],
    ['Verzeichnis und Abgabe', `
      <p>Setze den Cursor ans Ende deiner Hausarbeit. Unter „Referenzen“ fügst du mit „Quellenverzeichnis“ die verwendete Literatur ein.</p>
      <ul>
        <li>Vergleiche jeden Kurzbeleg mit dem Eintrag im Verzeichnis. Stimmen Namen und Erscheinungsjahr?</li>
        <li>Kontrolliere wörtliche Zitate samt Seitenzahl am Original. Teste die DOI-Links.</li>
        <li>Speichere die bearbeitbare Fassung als .kwrite. Für eine PDF-Abgabe wähle „Datei“ und „Drucken“, dann im Druckdialog „Als PDF speichern“, sofern verfügbar.</li>
      </ul>
      <p>Öffne die fertige Datei erneut und prüfe Seitenumbrüche und Verzeichnis.</p>
      ${write}`],
  ];
  return `<section class="portal-research" id="hausarbeit" aria-labelledby="paper-title">
    <h2 id="paper-title">Von der Quelle zur Hausarbeit</h2>
    <div class="portal-study">
      <nav aria-label="Schritte zur Hausarbeit" hidden>${steps.map(([title],index)=>`<button type="button" aria-controls="paper-step-${index}">${icon(['search','file','write','forms'][index])}${index+1}. ${title}</button>`).join('')}</nav>
      <div>${steps.map(([title,html],index)=>`<section id="paper-step-${index}" aria-labelledby="paper-heading-${index}">
        <h3 id="paper-heading-${index}" tabindex="-1">${index+1}. ${title}</h3>
        ${html}
      </section>`).join('')}
        <div class="portal-study-actions" hidden>
          <button type="button" data-study-back class="portal-link portal-link--secondary">${icon('previous')}Zurück</button>
          <button type="button" data-study-next class="portal-link portal-link--secondary">${icon('next')}Weiter</button>
        </div>
      </div>
    </div>
    <details id="ocr-datenschutz">
      <summary>Was passiert bei der Texterkennung (OCR)?</summary>
      <p>Öffne in der PDF-App den Scan und gehe zur gewünschten Seite. Unter „Erweitert“ öffnest du „Texterkennung (OCR)“ und wählst Deutsch oder Englisch.</p>
      <p>Erst nach deiner Zustimmung über „Laden und Seite erkennen“ lädt der Browser Tesseract und die Sprachdaten von jsDelivr. Dabei erhält der Dienst Verbindungsdaten wie deine IP-Adresse.</p>
      <p>Die Texterkennung läuft auf deinem Gerät. Das Dokument und der erkannte Text werden dafür nicht übertragen. Prüfe Namen, Zahlen und Zitate am Scan, denn die Erkennung kann sich irren.</p>
    </details>
    <details>
      <summary>Welche Dateiformate kann ich verwenden?</summary>
      <table><caption>Formate für die Hausarbeit</caption>
        <thead><tr><th>App</th><th>Öffnen oder importieren</th><th>Speichern oder ausgeben</th></tr></thead>
        <tbody>
          <tr><th scope="row">References</th><td>RIS, BibTeX, CSL-JSON, KREF, PDF</td><td>RIS, BibTeX, CSL-JSON, KREF mit Anhängen und Notizen</td></tr>
          <tr><th scope="row">Write</th><td>KWRITE, DOCX, TXT, Markdown, HTML, TeX</td><td>KWRITE, DOCX, TXT, HTML, PDF über den Druckdialog</td></tr>
          <tr><th scope="row">PDF</th><td>PDF, KPDF</td><td>KPDF als Arbeitsdatei, PDF als Ausgabe</td></tr>
        </tbody>
      </table>
    </details>
  </section>`;
}

function supportsPlanning(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 70;
}

const planSteps = [
  ['Offen','Plakat am Markt aufhängen'],
  ['In Arbeit','Bühnenplan mit der Band abstimmen'],
  ['Erledigt','Stadtgarten reservieren'],
];
const projectNote = 'Am Samstag bis 11 Uhr die Mikrofone für den Soundcheck aufbauen.';

function supportsStarterHelp(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 74;
}

function supportsForms(version) {
  if (!supportsFlow(version)) return false;
  const [major,minor] = version.split('.').map(Number);
  return major === 0 && minor < 76;
}

function supportsTeam(version) {
  return supportsStarterHelp(version) && supportsForms(version);
}

function teamSection() {
  return `<section class="portal-team" id="team" aria-labelledby="team-title">
    <h2 id="team-title">Gerät und Freigaben</h2>
    <p>Teile Projekte im Bereich „Team“ ohne Konto. Deine <a href="/konto/?bereich=sicherheit#geraete">Kontoanmeldungen</a> verwaltest du getrennt davon.</p>
    <div class="flow-info">
      <p><strong>Speicherort</strong>Projekte, Anhänge und Geräteschlüssel liegen in diesem Browserprofil. Exportierte Dateien liegen dort, wo du sie speicherst.</p>
      <p><strong>Manueller Abgleich</strong>Nur der Eigentümer verteilt Updates als verschlüsselte, signierte Dateien. Es gibt keinen automatischen Abgleich im Hintergrund.</p>
      <p><strong>Geräte prüfen</strong>Tauscht Gerätekarten aus und vergleicht den vollständigen Fingerabdruck über einen zweiten Kanal, etwa am Telefon. Erst dann erteilt der Eigentümer Zugriff.</p>
    </div>
    <div class="team-local">
      <h3>Dieses Browserprofil</h3>
      <p>Erst auf Klick liest die Seite den lokalen Stand mit Fingerabdrücken, Projektanzahl und Freigaben. Projektnamen und Inhalte bleiben in Team. Die Übersicht wird nicht hochgeladen.</p>
      <div class="portal-actions">
        <button type="button" class="portal-link portal-link--primary" data-team-read aria-controls="team-status" hidden>${icon('check')}<span>Lokal prüfen</span></button>
        <button type="button" class="portal-link portal-link--secondary" data-team-hide hidden>${icon('eye-off')}Ausblenden</button>
        ${link('/toolkit/studio/#app=team','Team öffnen','team','quiet')}
      </div>
      <noscript>Öffne Team direkt oder aktiviere JavaScript für die lokale Übersicht.</noscript>
      <p role="status" aria-atomic="true"></p>
      <div id="team-status" hidden>
        <strong>Dein Gerätefingerabdruck</strong>
        <code></code>
        <h3>Von dir erteilte Freigaben</h3>
        <ul></ul>
      </div>
    </div>
    <details>
      <summary>Rollen und Widerruf</summary>
      <p>Mit „Lesen“ kannst du das Projekt ansehen. Mit „Bearbeiten“ kannst du Änderungen an den Eigentümer zurückgeben. Nur der Eigentümer verwaltet die Freigaben.</p>
      <p>Öffne das Projekt über „Widerruf in Team“. Vergleiche den Fingerabdruck und wähle beim richtigen Gerät „Widerrufen“. Bereits verteilte Kopien bleiben erhalten. Prüfe danach hier erneut, ob die Freigabe verschwunden ist.</p>
    </details>
  </section>`;
}

function supportsFlow(version) {
  if (!releaseVersion.test(version ?? '')) return false;
  const [major,minor] = version.split('.').map(Number);
  return major > 0 || minor >= 73;
}

function flowTemplates(forms) {
  return `<section class="portal-flow" id="ablaeufe" aria-labelledby="flow-title">
    <h2 id="flow-title">Abläufe ausprobieren</h2>
    <p>Wer hilft beim Sommerfest? Bereinige die Liste der Helfer oder bereite die Schichten als JSON-Datei vor.</p>
    <div class="flow-info">
      <p><strong>Datenfluss</strong>Die Eingabe gelangt nur in die Vorschau und ins Ergebnis in diesem Tab. Nichts wird hochgeladen.</p>
      <p><strong>Rechte</strong>Du gibst nur den Text im Feld für die Vorschau frei. Den Download startest du separat.</p>
      <p><strong>Kosten</strong>Beide Beispiele laufen kostenlos und ohne Konto.</p>
    </div>
    <div data-flow-lab hidden>
      <div class="portal-actions" role="group" aria-label="Vorlage">
        <button type="button" class="portal-link portal-link--secondary" data-recipe="list" aria-pressed="true">${icon('forms')}Liste bereinigen</button>
        <button type="button" class="portal-link portal-link--secondary" data-recipe="json" aria-pressed="false">${icon('download')}Smart Export</button>
      </div>
      <p id="flow-help"></p>
      <div class="flow-columns">
        <div>
          <label><textarea rows="7" maxlength="16000" aria-describedby="flow-help" autocomplete="off" spellcheck="false" placeholder=" "></textarea><span>Eingabe</span></label>
          <div class="portal-actions">
            <button type="button" class="portal-link portal-link--primary" data-flow-preview>${icon('eye')}Vorschau freigeben</button>
            <button type="button" class="portal-link portal-link--secondary" data-flow-reset>${icon('reset')}Beispiel laden</button>
          </div>
        </div>
        <div class="flow-output">
          <h3>Vorschau</h3>
          <p role="status" aria-atomic="true"></p>
          <pre tabindex="0" hidden></pre>
          <button type="button" class="portal-link portal-link--primary" data-flow-run hidden>${icon('add')}Datei erstellen</button>
          <a class="portal-link portal-link--primary" download hidden>${icon('download')}<span></span></a>
        </div>
      </div>
    </div>
    <p>In Flow kannst du auch mehrere Dateien auf einmal verarbeiten.${forms ? ' Mit Forms erstellst du lokale Umfragen und übernimmst Antworten aus JSON-Dateien in Data.' : ''}</p>
    <div class="portal-actions">
      ${link('/toolkit/studio/#app=flow','Flow öffnen','flow','quiet')}
      ${forms ? link('/toolkit/studio/#app=forms','Forms öffnen','forms','quiet') : ''}
    </div>
  </section>`;
}

function capturedLink({area, asset, name, task, keywords, description, screenshot}, revision, direct = true) {
  return `<li
    data-keywords="${keywords} ${description}" data-title="${name}" data-description="${description}"
    data-image="${assetRoot}apps/${asset}.webp?v=${revision}" data-alt="${screenshot}">
    <a data-cursor-link href="/toolkit/studio/#app=${area}${!direct || ['home','documents'].includes(area) ? '' : '&amp;editor=1'}">
      <img src="${assetRoot}apps/${asset}.svg?v=${revision}" decoding="async" width="32" height="32" alt="">
      <strong>${name}</strong><span>${task}</span>${icon('arrow')}
    </a>
    <button type="button" aria-label="${name} ausprobieren" data-enlarge hidden>${icon('expand')}</button>
  </li>`;
}


function planningLinks(flow, forms, revision, hasPlanningShots) {
  const apps = [
    ['boards','Boards','Projekt planen','Whiteboard Kanban Mindmap Planung Karten Projekte Aufgaben organisieren'],
    ['notes','Notes','Notizen sammeln','Notizbuch Notizen Schnellnotiz Wissen Querverweise Ideen merken Wissensgraph'],
  ];
  if (flow) apps.push(
    ['flow','Flow','Abläufe automatisieren','Automatisierung Stapelverarbeitung Smart Export Listen bereinigen'],
  );
  if (forms) apps.push(
    ['forms','Forms','Umfragen erstellen','Fragebogen Formular Formulare Umfrage Antworten Befragung'],
  );
  return `<ul id="planning-apps" aria-label="Weitere Arbeitsbereiche">${apps.map(([app,name,task,keywords])=>{
    const capture = hasPlanningShots && planningCaptures.find(item => item.area === app);
    if (capture) return capturedLink({...capture,name,task,keywords}, revision, false);
    return `
    <li data-project="${app}" data-keywords="${keywords}">
      <a data-cursor-link href="/toolkit/studio/#app=${app}">
        <i>${icon(app)}</i><strong>${name}</strong><span>${task}</span>${icon('arrow')}
      </a>
    </li>`;
  }).join('')}</ul>`;
}

function projectPreview(flow, forms) {
  return `<div class="portal-project-preview" hidden>
    <div data-preview-project="boards">
      <h3>Boards · Sommerfest</h3>
      ${planSteps.map(([stage,task])=>`<p><strong>${stage}</strong>${task}</p>`).join('')}
      ${link('#mini-board','Aufgaben verschieben','boards','quiet')}
    </div>
    <div data-preview-project="notes">
      <h3>Notes · Aufbau am Samstag</h3>
      <p>${projectNote}</p>
      ${link('#mini-note','Notiz bearbeiten','notes','quiet')}
    </div>
    ${flow ? `<div data-preview-project="flow">
      <h3>Flow · Helferliste</h3>
      <p><strong>Eingabe</strong>Mira, Tom, Mira</p>
      <p><strong>Ergebnis</strong>Mira, Tom</p>
      ${link('#ablaeufe','Liste bereinigen','flow','quiet')}
    </div>` : ''}
    ${forms ? `<div data-preview-project="forms">
      <h3>Forms · Schichtplanung</h3>
      <p>Wann kannst du beim Sommerfest helfen?</p>
      <p><strong>Aufbau</strong>10 bis 12 Uhr</p>
      <p><strong>Abbau</strong>18 bis 20 Uhr</p>
      <p>Sammle die Antworten als JSON-Dateien und werte die Schichten in Data aus.</p>
    </div>` : ''}
  </div>`;
}

function miniBoard() {
  return `<section class="portal-plan" id="mini-board" aria-labelledby="plan-title">
    <h2 id="plan-title">Ein Sommerfest planen</h2>
    <p>Probiere Boards und Notes ohne Konto aus. Wechsle zwischen den Beispielen und kehre zu deinem Text zurück. Änderungen bleiben bis zum Neuladen auf dieser Seite.</p>
    <template data-remove104>${icon('clear')}</template>
    <div class="portal-plan-tools" hidden>
      <form data-plan-create>
        <label><input name="task" type="text" required maxlength="100" placeholder=" " autocomplete="off"><span>Neue Aufgabe</span></label>
        <button type="submit" class="portal-link portal-link--launch">${icon('add')}Karte anlegen</button>
      </form>
      <button type="button" class="portal-link portal-link--secondary" data-plan-reset>${icon('reset')}Beispiel zurücksetzen</button>
    </div>
    <div class="portal-plan-columns">
      ${planSteps.map(([stage,task],index)=>`<section data-stage="${index}" aria-labelledby="plan-step-${index}">
        <h3 id="plan-step-${index}">${stage}</h3>
        <ul><li><span>${task}</span></li></ul>
      </section>`).join('')}
    </div>
    <p role="status" aria-atomic="true"></p>
    <div class="portal-plan-note">
      <label id="mini-note"><textarea rows="3" maxlength="400" placeholder=" " readonly>${projectNote}</textarea><span>Notes · Aufbau am Samstag</span></label>
      <button type="button" class="portal-link portal-link--secondary" data-plan-copy hidden>${icon('boards')}Notiz als Karte übernehmen</button>
    </div>
    <div class="portal-actions">
      ${link('/toolkit/studio/#app=boards','Boards öffnen','boards','quiet')}
      ${link('/toolkit/studio/#app=notes','Notes öffnen','notes','quiet')}
    </div>
  </section>`;
}

function starterHelp() {
  return `<details class="portal-help" id="starthilfe">
    <summary>Wie öffne und speichere ich eine Datei?</summary>
    <p><strong>Weiterarbeiten</strong> · <a href="/toolkit/studio/">Toolkit</a> öffnet die letzte Sitzung. Mit einem direkten App-Link kannst du dich auf die Dokumente dieser App beschränken.</p>
    <p><strong>Vorhandene Datei</strong> · Wähle <a href="/toolkit/studio/#app=home">Toolkit</a> und dann „Öffnen“. Unter „Documents“ findest du die lokale Ablage für dieses Browserprofil.</p>
    <p><strong>Neue Datei</strong> · Starte mit <a href="/toolkit/studio/#app=writer&amp;editor=1">Write für Texte</a>, <a href="/toolkit/studio/#app=slides&amp;editor=1">Present für Folien</a> oder <a href="/toolkit/studio/#app=data&amp;editor=1">Data für Tabellen</a>. Die Einführung beim ersten Start kannst du überspringen.</p>
    <p><strong>Ein Beispiel für Write</strong> · Drücke bei einem neuen Text <kbd>Strg</kbd> + <kbd>S</kbd>. Gib einen Dateinamen ein und wähle „Word-Dokument (.docx)“ und „Browser-Downloads“. Klicke auf „Speichern“. Du findest die Datei in der Downloadliste deines Browsers.</p>
    <p><strong>Automatische Sicherung</strong> · Aktiviere sie für das jeweilige Dokument. Nach „Speichern unter“ folgen weitere Änderungen der gewählten, beschreibbaren Dokumentdatei. Downloads und Exporte bleiben separate Kopien. Bei einer externen Änderung prüfe die Datei vor dem nächsten Speichern.</p>
    <p>Die lokale Ablage bleibt an das Browserprofil gebunden. Speichere wichtige Dateien zusätzlich auf deinem Gerät, bevor du Websitedaten löschst.</p>
  </details>`;
}

function toolFinder(revision, captureVersion, planning, flow, forms) {
  const links = portalApps.map(app => capturedLink(app, revision)).join('');
  const [major, minor] = (captureVersion || '').split('.').map(Number);
  const hasPlanningShots = major > 0 || minor >= 83;
  const initial = portalApps[0];
  return `<section class="portal-finder" id="werkzeuge" aria-label="Werkzeugfinder">
    <div class="portal-choices">
      <div role="search" aria-label="App finden" hidden>
        ${icon('search')}
        <label><input type="search" placeholder=" " autocomplete="off" aria-describedby="finder-help" aria-controls="finder-results${planning ? ' planning-apps' : ''}">
          <span>Was möchtest du tun?</span>
        </label>
        <button type="button" aria-label="Suche zurücksetzen" title="Suche zurücksetzen" hidden>${icon('clear')}</button>
      </div>
      <p id="finder-help" hidden>Suche etwa nach „Brief“, „Referat“ oder „Budget“. <span class="portal-keys">Wähle mit den Pfeiltasten und öffne mit Enter.</span><span class="portal-touch">Tippe auf eine App, um sie auszuprobieren.</span></p>
      <p role="status" aria-atomic="true"></p>
      <div class="shelf-wrap">
      <button hidden type="button" class="shelf-left" aria-label="Vorherige Apps">${icon('arrow')}</button>
      <button hidden type="button" class="shelf-right" aria-label="Weitere Apps">${icon('arrow')}</button>
      <div class="store-shelf">
      <ul id="finder-results">${links}</ul>
      ${planning ? planningLinks(flow, forms, revision, hasPlanningShots) : ''}</div></div>
    </div>
    <figure class="portal-shot">
      <a href="${assetRoot}apps/${initial.asset}.webp?v=${revision}" title="Bildschirmaufnahme vergrößern">
        <img src="${assetRoot}apps/${initial.asset}.webp?v=${revision}" width="1920" height="1080" loading="lazy" decoding="async" alt="${initial.screenshot}">
      </a>
      <figcaption><strong>${initial.name}</strong> <span>${initial.description}</span>
        ${captureVersion ? `<small>Bildschirmaufnahmen · ${captureVersion}</small>` : ''}
      </figcaption>
    </figure>
    ${planning && (!hasPlanningShots || forms) ? projectPreview(flow, forms) : ''}
    <dialog aria-label="Interaktive Demo">
      <form method="dialog"><strong></strong><button type="submit" aria-label="Schließen" autofocus>${icon('clear')}</button></form>
      <div class="demo-screen"><img alt="" width="1920" height="1080"></div>
      <div class="shot-footer"><span role="status"></span><a class="portal-link portal-link--launch">App öffnen</a></div>
    </dialog>
  </section>`;
}

function brandPreview() {
  const layouts = [
    ['poster','Plakat','Kultur','Sommerfest','14. Juni · Stadtgarten'],
    ['concert','Programm','Kultur','Klavierabend','19 Uhr · Kleiner Saal'],
    ['lecture','Vortrag','Bildung','Stadt im Wandel','Seminar für Architektur'],
    ['meeting','Einladung','Büro','Jahrestreffen','8. Oktober · Hamburg'],
  ];
  return `<section class="portal-brand-lab" id="marke" aria-labelledby="brand-title" hidden>
    <h2 id="brand-title">Deine Marke auf einer Vorlage</h2>
    <div class="portal-brand-layout">
      <form>
        <label>Vorlagen filtern<select name="category"><option value="">Alle Bereiche</option><option>Kultur</option><option>Bildung</option><option>Büro</option></select></label>
        <label>Vorlage<select name="template">${layouts.map(([id,label,category,title,subtitle])=>
          `<option value="${id}" data-category="${category}" data-title="${title}" data-subtitle="${subtitle}">${label}</option>`).join('')}</select></label>
        <label>Schrift<select name="font"><option>Inter</option><option>Georgia</option><option>Arial</option><option>Courier New</option></select></label>
        <label>Akzent<input type="color" name="accent" value="#a71840"></label>
        <label>Text<input type="color" name="ink" value="#162643"></label>
        <label>Papier<input type="color" name="paper" value="#fff3cd"></label>
        <label>Zweiter Akzent<input type="color" name="second" value="#efb82d"></label>
        <button type="reset" class="portal-link">${icon('reset')} Zurücksetzen</button>
        ${link('/toolkit/studio/#app=design&amp;editor=1', 'Profil in Design öffnen', 'arrow', 'launch', ' data-brand-editor')}
      </form>
      <div>
        <div class="portal-compare">
          ${['Vorher','Nachher'].map(label=>`<figure>
            <figcaption>${label}</figcaption>
            <div class="portal-print">
              <svg viewBox="0 0 300 145" aria-hidden="true">
                <circle cx="92" cy="72" r="69"/><circle cx="210" cy="72" r="69"/>
                <path d="M92 3a69 69 0 0 1 0 138V3M210 3a69 69 0 0 0 0 138V3"/>
              </svg>
              <strong></strong><span></span>
            </div>
          </figure>`).join('')}
        </div>
        <p data-contrast role="status"></p>
        <p>Design übernimmt die Farben und die Schrift. Über „Marke &amp; Layout“ wendest du sie auf die ausgewählten Ebenen an.</p>
      </div>
    </div>
  </section>`;
}

function productPreview(version, revision) {
  const available = supportsToolkitPreview(version);
  const screen = available ? `<iframe title="Kulinna Toolkit · Editierbare Vorschau" data-src="${previewRoot}v${version}/"
    width="1920" height="1080" sandbox="allow-scripts${supportsOriginalPreview(version) ? ' allow-forms' : ''}" referrerpolicy="no-referrer" loading="lazy"></iframe>` :
    `<img src="${assetRoot}apps/write.webp?v=${revision}" width="1920" height="1080" alt="Write im Kulinna Toolkit">`;
  return `<section class="portal-product" id="vorschau" aria-labelledby="portal-preview-title">
    ${available ? `<p class="portal-kicker">Browser · ${version}</p>` : ''}
    <h2 id="portal-preview-title">Vorschau</h2>
    ${available && supportsOriginalPreview(version) ? `<div class="portal-examples" role="group" aria-label="Beispiel in der Vorschau öffnen" hidden>
      <button type="button" data-example="writer">${icon("file")}<span>Write</span> Text bearbeiten</button>
      <button type="button" data-example="slides">${icon('grid')}<span>Schule</span> Portfolio vorstellen</button>
      <button type="button" data-example="references">${icon('file')}<span>Studium</span> Quellen sammeln</button>
      <button type="button" data-example="data">${icon('type')}<span>Büro</span> Projektbudget planen</button>
    </div>
    <p class="portal-example-help">Wechsle oben zwischen den Beispielen und kehre zu deinem Text zurück. Änderungen bleiben bis zum Neuladen in der Vorschau. Mit „Im Toolkit weiterarbeiten“ übernimmst du das geöffnete Beispiel.</p>` : ''}
    <div class="portal-preview-layout">
      ${available ? `<button class="portal-preview-fullscreen" type="button" aria-label="Vorschau im Vollbild öffnen" title="Vorschau im Vollbild öffnen" aria-controls="portal-preview-frame" hidden>
        <span data-expand>${icon('expand')}</span><span data-shrink hidden>${icon('shrink')}</span>
      </button>` : ''}
      <div class="portal-preview-stage" id="portal-preview-frame">
        <div class="portal-preview-screen">${available ? `<button type="button" data-start-demo>${icon("play")}Demo starten</button>` : ''}${screen}</div>
        ${available ? `<div class="portal-preview-actions">
          ${link('/toolkit/studio/', 'Im Toolkit weiterarbeiten', 'arrow', 'continue', ' data-portal-continue')}
          <p data-preview-feedback role="status" hidden></p>
        </div>` : ''}
      </div>
    </div>
  </section>`;
}

function linkedChart(revision) {
  const days = [['Freitag',120],['Samstag',180],['Sonntag',90]];
  const modes = [
    ['live', 'Live', 'Das Diagramm übernimmt jede gültige Änderung sofort.'],
    ['confirm', 'Mit Bestätigung', 'Die bisherigen Werte bleiben sichtbar, bis du die Änderung bestätigst.'],
    ['frozen', 'Eingefroren', 'Der aktuelle Stand bleibt erhalten. Wechsle zurück zu „Live“, um die neuesten Werte zu laden.'],
    ['independent', 'Unabhängig', 'Die Kopie hat eigene Zahlen. Änderungen an der Quelle wirken sich nicht mehr auf sie aus.'],
  ];
  const image = name => `<img src="${assetRoot}apps/${name}.svg?v=${revision}" alt="" width="30" height="30">`;
  return `<section class="portal-chart" id="diagramm" aria-labelledby="chart-title">
    <h2 id="chart-title">Wie viele Karten sind verkauft?</h2>
    <div data-chart-demo hidden>
      <p>Ändere die Verkaufszahlen für das Festival. Pro Abend gibt es 200 Plätze.</p>
      <div class="portal-chart-grid">
        <div>
          <h3>${image('data')}Data · Kartenverkauf</h3>
          <div class="portal-counts">${days.map(([day,value])=>`<label><input type="number" value="${value}" min="0" max="200" required placeholder=" " aria-describedby="chart-status"><span>${day}</span></label>`).join('')}</div>
          <label class="portal-chart-mode">Verknüpfung<select>${modes.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label>
          <div class="portal-chart-actions">
            <button type="button" class="portal-link portal-link--launch" data-accept hidden>${icon('enter')}Werte übernehmen</button>
            <button type="button" class="portal-link portal-link--secondary" data-chart-reset>${icon('reset')}Zurücksetzen</button>
          </div>
        </div>
        <figure>
          <figcaption>${image('present')}Present · Festivalwochenende</figcaption>
          <ol>${days.map(([day,value])=>`<li><span>${day}</span><div aria-hidden="true"><i></i></div>
            <strong>${value}</strong><input type="number" aria-label="Kopie ${day}" aria-describedby="chart-status" min="0" max="200" required hidden></li>`).join('')}</ol>
          <p>Insgesamt <strong data-chart-total></strong> von 600 Karten</p>
        </figure>
      </div>
      <p id="chart-status" role="status" aria-atomic="true"></p>
    </div>
    <details><summary>Was bedeuten die vier Verbindungszustände?</summary><dl>
      ${modes.map(([id,label,text])=>`<dt>${label}</dt><dd data-mode="${id}">${text}</dd>`).join('')}
    </dl></details>
  </section>`;
}

// Each feed can advance separately. Use the actual version string for each platform.
const releaseNotes = {
  '0.104.0': () => `<p>Neue Handstrich-Symbole kennzeichnen Werkzeuge für Text, Tabellen und Gestaltung. Sieh dir in Present an, wie sich mehrere Klickgruppen überlagern. <a href="/#zeitsteuerung">Zwei Klicks ausprobieren</a></p>`,
  '0.103.0': () => `<p>Vergleiche Folie, Brief und Animation vor dem Übernehmen einer Projektvorlage. Schütze einzelne Gestaltungen vor Änderungen und prüfe den Textkontrast auf Fotos. Motion unterstützt jetzt bis zu 100 Ebenen.</p>`,
  '0.102.0': windows => `<p>Bearbeite große CSV-Dateien in einer Arbeitskopie und prüfe deine Änderungen vor dem Speichern. Rechnungen übernehmen Farben und Schriften aus deinem Standard. Lege die Steuerregel beim Unternehmen fest und ändere sie bei Bedarf auf der einzelnen Rechnung.</p>${windows==='0.102.0'?'<p>Das neue Windows-Setup räumt beim Wiederherstellen der App-Fenster das zusätzliche Toolkit-Symbol aus der Taskleiste.</p>':''}`,
  '0.101.0': windows => `<p>Gestalte Rechnungen mit eigenem Briefpapier aus Design. Richte Objekte an Hilfslinien aus und springe in Write von einer Quelle zu allen Zitaten. PDF speichert Prüfrunden und öffnet den ersten offenen Kommentar.</p>${windows?'<p>Für die neue Fenstersteuerung in Windows installiere einmal das Setup. Das inkrementelle Update bringt die Oberfläche auf den neuesten Stand.</p>':''}`,
  '0.100.0': () => `<p>In PDF kannst du ausgewählte Kommentare als Prüfrunde speichern und beim ersten offenen Punkt weitermachen. Erledigte Kommentare lassen sich wieder öffnen.</p>
    <a href="/#kommentare92">Kommentar in der Einladung zur Sternwarte ausprobieren</a>`,
  '0.99.0': windows => `<p>Das Hauptmenü bündelt den Einstieg in deine Dokumente. Die Starthilfe führt dich direkt zum passenden Werkzeug.</p>
    ${windows === '0.99.0' ? '<p>Nach einem unterbrochenen Update hilft dir Toolkit beim Neustart. Die Einstellungen zeigen die Versionen der Windows-App und der Oberfläche getrennt.</p>' : ''}`,
  '0.98.0': () => `<p>Wechsle direkt zwischen den zuletzt bearbeiteten Dokumenten. Das neue Hauptmenü, klarer gruppierte Werkzeuge und einheitliche Einstellungen erleichtern die Orientierung.</p>`,
  '0.97.0': () => `<p>Projektpakete nehmen gespeicherte Dokumente, Unterordner und Projektkopien offline mit. Prüfe vor dem Wechsel fehlende Medien und löse Namenskonflikte einzeln. Write und Code behalten ihre Tab-Reihenfolge beim Neustart.</p>`,
  '0.96.0': () => `<p>Die Exportprüfung zeigt mögliche Probleme und führt zur betroffenen Stelle. Die Komplettsicherung lässt sich im Hintergrund abbrechen. Code aktualisiert geänderte Vorschauabschnitte. Der Formatvergleich zeigt, was beim Austausch erhalten bleibt.</p>`,
  '0.95.0': () => `<p>Projektvorlagen bringen Farben, Schrift und Bewegung in Design und Motion. Present und Write übernehmen passende Teile. Vor dem Anwenden kannst du die Änderungen prüfen und anschließend im aktuellen Dokument gemeinsam zurücknehmen.</p>`,
  '0.94.0': () => `<p>Aus einer Notiz wird eine verknüpfte Karte und daraus ein Flow-Schritt. Kopien bleiben unabhängig. Große Boards zeichnen gezielt den sichtbaren Ausschnitt und seine Umgebung.</p>`,
  '0.93.0': () => `<p>Data erklärt Formelpfade und übergibt ausgewählte Zeilen an Rechnungen. Prüfe Centbeträge vor dem Export. Große CSV-Dateien haben eine eigene Analyseansicht.</p>`,
  '0.92.0': () => `<p>Offene PDF-Kommentare filtern, zur Markierung springen und erledigte Punkte wiederfinden. Die Vorschau der Sternwarte zeigt das Ergebnis direkt im Browser.</p>`,
  '0.91.0': () => `<p>Write prüft Verweise und Fußnoten vor der Abgabe. References führt doppelte Quellen zusammen. Die Lineale passen sich dem Zoom an. Für die neue Fensterverwaltung unter Windows installiere das vollständige Setup.</p><a href="/#arbeit91">Musterarbeit vergleichen</a>`,
  '0.90.0': () => `<p>Present bekommt eine Zeitleiste und eigene Vorlagen. Übertrage dein Profil offline mit einer .ktransfer-Datei. Die ZIP-Sicherung enthält zusätzlich einzeln lesbare Dokumentdateien. Installiere für die neue Fensterverwaltung und den Explorer-Zugriff einmal das Windows-Setup. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p><a href="/#zeitsteuerung">Zwei Klicks in Present ausprobieren</a>`,
  '0.89.1': () => `<p>Beim Export aller Appdaten siehst du den aktuellen Schritt, den Download des Windows-Setups und den Fortschritt der ZIP-Erstellung.</p>`,
  '0.89.0': () => `<p>Beim Gerätewechsel kannst du ein vorhandenes Profil nach Bestätigung ersetzen und den vorherigen Stand zurückholen. Die Seitenleiste bleibt bei kurzen Mausbewegungen offen. Die Befehlssuche führt zu Fundstellen in deinen Dokumenten.</p><a href="/#geraetewechsel">Gerätewechsel erklären lassen</a>`,
  '0.88.0': () => `<p>Speichere zusammengehörige Tabs als Gruppe. Übertrage Einstellungen und sichere deine Appdaten. Die Lineale passen sich dem Zoom an. Auf der Website kannst du jede App in einer eigenen Demo ausprobieren. Das Windows-Setup ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>`,
  '0.87.0': () => `<p>Prüfe vor dem Update den Speicherstand deiner Dateien. Auf der Website öffnet ein Klick auf eine App ihre Bildschirmaufnahme. Über „App öffnen“ geht es in den Editor.</p>`,
  '0.86.0': windows => `<p>Ordne Apps in eigenen Ordnern. Boards, Notes und Flow findest du unter „Weitere“. In Present zeigt die Galerie die Bewegungen vor dem Anwenden. In Write, Present und Data stellst du die Zellgröße direkt ein.</p>${windows==='0.86.0'?'<p>Für die neuen Windows-Taskleistensymbole brauchst du das Setup. Das unsignierte Paket kann eine Windows-Warnung auslösen.</p>':''}`,
  '0.85.0': windows => `<p>In Present startet der nächste Klick den nächsten Effekt. Laufende Animationen spielen weiter. Lass einzelne Buchstaben einfliegen, auftauchen oder springen. Mit einer Vorlage für die ganze Folie folgen die Elemente ihrer sichtbaren Position von oben nach unten und von links nach rechts.</p>
    ${windows==='0.85.0'?'<p>Für den lokalen SQLite-Index installiere einmal das neue Windows-Setup. Die neuen Present-Effekte bekommst du auch über das inkrementelle Update. Die Inhalte bleiben in IndexedDB. Windows kann beim unsignierten „Kulinna Toolkit Setup.exe“ einen unbekannten Herausgeber melden.</p>':''}`,
  '0.84.0': windows => `<p>Fahre im Toolkit über Write, Present, Data oder References, um den Inhalt vor dem Öffnen zu sehen. Mit der Tabulatortaste erhältst du dieselbe Vorschau.</p>
    <p>Beim Speichern unter einem neuen Namen folgt die automatische Sicherung der gewählten Datei. Beim Markieren im PDF erscheint „Kommentieren“ nach dem Loslassen.</p>
    ${windows==='0.84.0'?'<p>Für .NET 10 und die korrigierten Symbole in der Taskleiste installiere einmal „Kulinna Toolkit Setup.exe“. Das inkrementelle Update aktualisiert die Oberfläche. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>':''}`,
  '0.83.0': windows => `<p>Liquid Glass bringt Lichtkanten und durchscheinende Flächen in die Werkzeugleisten. Die Dokumente selbst bleiben klar lesbar.</p>
    <p>Plane ein Sommerfest in Boards, verknüpfe in Notes den Aufbauplan mit der Materialliste und entferne mit Flow doppelte Einträge. Im <a href="/#werkzeuge">Werkzeugfinder</a> kannst du alle drei Apps vor dem Öffnen ansehen.</p>
    ${windows==='0.83.0'?'<p>Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>':''}`,
  '0.82.0': windows => `<p>PDF-Kommentare bleiben mit der markierten Textstelle verbunden. Für ChatGPT und andere Textwerkzeuge kannst du die Kommentare mit Seitenzahlen als Textdatei exportieren.</p>
    <p>Toolkit öffnet deine zuletzt verwendete Datei mit einem Klick. In Documents behältst du beim Wechsel den Überblick über deine Ordner. Ein Rechtsklick in der Seitenleiste zeigt die Schließoptionen der App.</p>
    ${windows==='0.82.0'?'<p>Für die neue Windows-Dateiverwaltung ist das vollständige Setup erforderlich.</p>':''}`,
  '0.81.0': windows => `<p>Die Seitenleiste zeigt beim Wechsel zwischen Apps früher eine Vorschau. Ein kurzer Farbhinweis zeigt, welches Fenster du aktiviert hast.</p>
    <p>PDF-Kommentare lassen sich in anderen PDF-Programmen lesen. Bei externen Dateien kannst du vor dem ersten Speichern zwischen Original und Kopie wählen.</p>
    ${windows==='0.81.0'?'<p>Für die neuen Taskleistensymbole ist das Windows-Setup erforderlich. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>':''}`,
  '0.80.0': (windows) => `<p>Beim Drücken hebt die Seitenleiste die gewählte App sofort hervor. Vorlagen laden ihre Bilder beim Scrollen. In großen Notizsammlungen läuft die Suche im Hintergrund.</p>
    ${windows==='0.80.0'?'<p>Das Windows-Setup ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>':''}`,
  '0.79.0': (windows) => `
      <p>Beim Wechsel zwischen Dokumenten aktualisiert Toolkit gezielt die betroffenen Schaltflächen. Auch in Code bleiben unveränderte Werkzeuge beim Markieren in Ruhe.</p>
      <p>Ein kurzer Lichtreflex hebt die aktive App hervor. Bei reduzierter Bewegung bleiben die neuen Übergänge aus.</p>
      ${windows==='0.79.0'?'<p>Das Windows-Setup ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>':''}`,
  '0.78.0': (windows,browser) => `
      <p>Öffne Toolkit, um mit deiner Sitzung weiterzuarbeiten. Beim direkten Start von Write oder Code bleiben die Tabs der anderen Apps für später erhalten.</p>
      <ul><li>Klicke erneut auf Documents, um zur Startseite zurückzukehren.</li>
      <li>Ziehe das Fenster an einer freien Stelle der geöffneten Seitenleiste.</li>
      <li>Wenn ein Update bereitsteht, findest du „Alles speichern und aktualisieren“ oben in den Einstellungen.</li></ul>
      ${windows==='0.78.0'?'<p>Installiere das Windows-Setup für die neue Fenstersteuerung und den Start einzelner Apps über das Startmenü. Die Datei ist unsigniert. Windows kann einen unbekannten Herausgeber melden.</p>':''}`,
  '0.77.1': () => `<p>Die horizontale Bildlaufleiste erscheint erst, wenn die Seite breiter als der Arbeitsbereich ist. Mit Umschalt und Mausrad kannst du auch bei ausgeblendeter Leiste seitlich scrollen.</p>${releaseNotes['0.77.0']()}`,
  '0.77.0': () => `
      <p>In PDF kannst du durch alle Seiten scrollen und markierte Stellen direkt kommentieren.</p>
      <ul><li>Markiere Text und wähle „Kommentar“ neben der Auswahl.</li>
      <li>Scrolle mit Umschalt seitwärts und mit Strg zum Zoomen. Halte die mittlere Maustaste zum Verschieben gedrückt.</li>
      <li>Bewege den Mauszeiger über Documents, um deine Ordner zu sehen.</li></ul>`,
  '0.76.0': (windows,browser) => `
      <p>In Boards, Notes und Flow gibt es neue Hilfen für deine Arbeit.</p>
      <ul><li>Boards hilft dir beim Anlegen der ersten Karte und zeigt, wie viele Aufgaben erledigt sind.</li>
      <li>Notes zählt Wörter und Zeichen und schätzt die Lesezeit.</li>
      <li>Flow führt dich mit Beispieldaten zur Vorschau. So kannst du das Ergebnis prüfen, bevor du eigene Dateien verwendest.</li></ul>
      ${supportsPlanning(browser) ? '<p><a href="/#mini-board">Boards und Notes am Beispiel eines Sommerfests ausprobieren</a></p>' : ''}
      ${supportsFlow(browser) ? '<a href="/#ablaeufe">Eine Helferliste mit Flow bereinigen</a>' : ''}`,
  '0.75.1': (windows,browser) => `
      ${windows==='0.75.1'?'<p><strong>Windows-Start reparieren</strong></p><p>Wenn Toolkit beim Start oder Öffnen einer Datei schließt, installiere das Windows-Setup 0.75.1. Es korrigiert den Zugriff auf den Autosave-Ordner. Ein reines Oberflächenupdate kann diese Programmdatei nicht ersetzen.</p>':''}
      ${releaseNotes['0.75.0'](windows,browser)}`,
  '0.75.0': (windows,browser) => `
      <p>Unter Einstellungen → Dokumente kannst du mit „Speicher prüfen“ einen Testtext lokal speichern und wiederherstellen. Der Bericht enthält keine Dokumentnamen oder Inhalte. Sichere wichtige Dateien weiterhin separat.</p>
      <p>Documents zeigt die Größe der Auswahl und verschiebt mehrere markierte Dateien gemeinsam. In Boards wiederholt Strg+Y eine rückgängig gemachte Änderung.</p>
      ${['0.75.0','0.75.1'].includes(browser)?'<p>Browser mit Web Locks halten die Arbeitsstände mehrerer Fenster beim Wiederherstellen getrennt.</p>':''}
      <a href="/#starthilfe">Dateien öffnen und speichern</a>`,
  '0.74.0': (windows,browser) => `
      <p>In Team teilst du lokale Projekte mit ausgewählten Geräten. Als Eigentümer vergibst du Lese- oder Bearbeitungsrechte und verteilst Updates manuell als verschlüsselte, signierte Dateien. Ein Widerruf lässt bereits verteilte Kopien bestehen.</p>
      ${supportsTeam(browser) ? '<a href="/#team">Gerät und Freigaben prüfen</a>' : ''}`,
  '0.73.0': (windows,browser) => `
      <p>Flow bereinigt Listen und wandelt Dateien mit Smart Export auch im Stapel um. In Forms erstellst du lokale Umfragen, sammelst Antworten als JSON-Dateien und wertest sie in Data aus.</p>
      ${supportsFlow(browser) ? '<a href="/#ablaeufe">Abläufe mit eigenen Daten ausprobieren</a>' : ''}`,
  '0.72.0': (windows,browser) => `
      <p>Die neue Animationsgalerie zeigt, wie sich räumlicher Zoom, verschiedene Bewegungsgeschwindigkeiten und Rhythmus auf eine Szene auswirken. Du kannst die Wiedergabe anhalten und einzelne Standbilder vergleichen.</p>
      ${supportsGallery(browser) ? '<a href="/#animationen">Animationen für Present und Motion ausprobieren</a>' : ''}`,
  '0.71.0': (windows,browser) => `
      <p>In References kannst du Quellen prüfen und in Write für deine Hausarbeit zitieren. Die PDF-App erkennt nach Zustimmung deutschen und englischen Text auf deinem Gerät.</p>
      ${supportsResearch(browser) ? '<a href="/#hausarbeit">Mit der Beispielbibliothek zur Hausarbeit</a>' : ''}`,
  '0.70.0': (windows,browser) => `
      <p>Mit Boards ordnest du Aufgaben auf einem Whiteboard und planst Projekte. Notes sammelt kurze Notizen und verknüpft zusammengehörige Themen.</p>
      ${supportsPlanning(browser) ? '<a href="/#mini-board">Boards und Notes ohne Konto ausprobieren</a>' : ''}`,
  '0.69.0': () => `
      <p>Ändere im Beispiel die Verkaufszahlen in Data und vergleiche die Auswirkungen auf das Diagramm in Present. Du kannst Werte direkt übernehmen, bestätigen, einfrieren oder als eigene Kopie bearbeiten.</p>
      <a href="/#diagramm">Verknüpftes Diagramm ausprobieren</a>`,
  '0.68.0': () => `
      <p>Die Startseite heißt jetzt Toolkit. Im Bereich Documents findest du deine Dateien und Ordner mit Vorschau.</p>
      <p>In Design kannst du unter „Einfügen“ mit „Marke &amp; Layout“ Farben und Schriften speichern, eine Farbvariante auf einer neuen Zeichenfläche anlegen und CSS-Variablen exportieren.</p>
      <p>Beim Wechsel zwischen Tabs bleibt der Arbeitsbereich im Blick. Den Zoom steuerst du über „Ansicht“.</p>
      <a href="/#marke">Farben und Schrift auf einer Vorlage vergleichen</a>`,
  '0.67.0': windows => `
      <p>Beim ersten Start kannst du deine Apps auswählen und einzeln ausprobieren. In den Einstellungen lässt sich die Einführung wiederholen.</p>
      <p>Im Explorer siehst du die Inhalte deiner Dokumente schon vor dem Öffnen. Mit einem Doppelklick öffnest du die Datei.</p>
      ${windows === '0.67.0' ? `<h3>Windows aktualisieren</h3>
      <p>Öffne den Updatehinweis über der Befehlssuche in der Seitenleiste. „Alles speichern und aktualisieren“ sichert deine Änderungen für den Neustart lokal. Externe Originaldateien bleiben unverändert.</p>
      <p>Für die neuen Symbole in der Windows-Taskleiste installiere das aktuelle Windows-Setup.</p>` : ''}`,
  '0.66.1': windows => `
      <p>„Alles speichern und aktualisieren“ sichert Änderungen für den Neustart lokal. Schließe offene Dialoge in allen Fenstern vor dem Update.</p>
      ${windows === "0.66.1" ? `<h3>Windows zeigt nur den Setup-Download?</h3>
      <p>Mit Version 0.59 bis 0.65 speicherst du deine Änderungen einmal selbst und klickst in den Einstellungen auf „Nach Updates suchen“. Wähle anschließend „Alles speichern und aktualisieren“.</p>
      <p>Wenn du das Windows-Setup 0.66.0 installiert hast oder die neue Fensterbewegung benötigst, speichere alle Dokumente, schließe das Toolkit und installiere einmal das Setup 0.66.1. Danach kannst du wieder direkt in der App aktualisieren.</p>` : ""}`,
  '0.66.0': windows => `
      <p>In Docs findest du Write, Present, Data und References zusammen. Von dort erreichst du den Explorer, deine Standards und Vorlagen.</p>
      <p>Die Apps folgen einer gemeinsamen Reihenfolge. In Code hast du mehr Platz für den Quelltext.</p>
      ${windows === "0.66.0" ? `<p>Für die sichtbare Fensterbewegung beim Ziehen an der Seitenleiste installiere einmal das neue Windows-Setup.</p>` : ""}
      <h3>Wann speichert das Toolkit?</h3>
      <p>Wenn du „Automatisch speichern“ aktivierst, sichert das Toolkit auch deine bisherigen Änderungen sofort. Die Einstellung gilt für das geöffnete Dokument, bis du es schließt.</p>
      <p>Bei einer externen Datei legst du zuerst über „Speichern unter“ eine Kopie in „Lokal“ an. Automatisch gespeichert wird diese Kopie. Die Originaldatei bleibt unverändert.</p>`,
  '0.65.0': () => `
      <p>Mit dem Schalter „Automatisch speichern“ entscheidest du für jedes offene Dokument einzeln, ob das Toolkit Änderungen lokal sichert. Die Einstellung gilt, bis du das Dokument schließt.</p>
      <p>Über die Befehlssuche öffnest du die „Speicherübersicht“. Dort siehst du, welche Dokumente im aktuellen Fenster noch ungesicherte Änderungen haben.</p>
      <h3>Eine externe Datei bearbeiten</h3>
      <p>Lege mit „Speichern unter“ zuerst eine Kopie in „Lokal“ an. Schalte dann „Automatisch speichern“ ein und bestätige mit „Aktivieren“. Die Originaldatei bleibt unverändert.</p>
      <h3>Weitere Änderungen</h3>
      <p>Beim Schließen fragt das Toolkit bei bereits gespeicherten Dokumenten nicht erneut nach. Die PDF-Verarbeitung lädt erst, wenn du sie brauchst.</p>`,
};
function portalReleases(browser, windows) {
  return [...new Set([browser,windows])].filter(version=>releaseNotes[version] || supportsStarterHelp(version))
    .sort((a,b)=>b.localeCompare(a,'en',{numeric:true}));
}

function repairNotice(windows) {
  return windows === '0.75.1'
    ? '<p>Toolkit schließt sich beim Start oder Öffnen einer Datei? Lade das Windows-Setup 0.75.1 herunter und führe es aus. Dafür kannst du Toolkit geschlossen lassen.</p>'
    : '';
}

function lesson(symbol, title, content) {
  return `<details class="portal-lesson" id="beispiel-${symbol}">
    <summary>${icon(symbol)}<span>${title}</span></summary>
    ${content}
  </details>`;
}

function projects97() {
  const cases=[
    ['Schule','write','Klassenbesuch','Schreibe eine Einladung für den Besuch der Sternwarte am 12. September. Ergänze die Klasse und den Treffpunkt.','Klasse','8b','Treffpunkt','Haupteingang der Sternwarte','Die Führung beginnt um 20 Uhr. Plane eine Viertelstunde für das Treffen vorab ein.','TXT'],
    ['Studium','notes','Lesekarte','Erstelle eine Lesekarte zu Platons Höhlengleichnis. Halte den zentralen Gedanken und eine eigene Frage fest.','Eigene Zusammenfassung','Die Gefangenen halten die Schatten für die Wirklichkeit.','Frage fürs Seminar','Was lässt uns eine gewohnte Sicht auf die Welt ändern?','Formuliere in eigenen Worten. Buch und Abschnitt stehen bereits in der Karte.','MD'],
    ['Verwaltung','grid','Kostenplan','Plane den Druck der Einladungen. Wie viel bleibt von 300 € nach Druck und 25 € Versand übrig?','Anzahl','250','Bruttopreis je Stück in €','0,85','Multipliziere Stückzahl und Preis. Der Versand fällt einmal an. Rote Zahlen bedeuten, dass das Budget überschritten ist.','CSV']
  ];
  return `<section class="portal-lessons" id="projekte97" aria-labelledby="cases-title97">
    <h2 id="cases-title97">Drei Projekte zum Ausprobieren</h2>
    <p>Ändere die Beispieldaten und nimm dein Ergebnis als Datei mit.</p>
    <div class="choose97" hidden>
      ${cases.map(([group,symbol,title],i)=>`<button type="button" aria-controls="case97-${i}" aria-expanded="false">${icon(symbol)}<span>${group}<strong class="name97">${title}</strong></span></button>`).join('')}
    </div>
    ${cases.map(([group,,title,description,label,a,label2,b,hint,ext],i)=>`
      <div class="case97" id="case97-${i}" hidden>
        <div>
          <p>${description}</p>
          ${i===1?'<a href="/muster/platon.pdf">Musterarbeit lesen (PDF)</a>':''}
          ${[[label,a],[label2,b]].map(([key,value],k)=>`<label>${key}${i===1?`<textarea rows="3" maxlength="500" autocomplete="off">${value}</textarea>`:`<input autocomplete="off" maxlength="${i===2?(k?9:6):240}" value="${value}" ${i===2?(k?'inputmode="decimal"':'inputmode="numeric"'):''}>`}</label>`).join('')}
          <details><summary>Hinweis zur Aufgabe</summary><p>${hint}</p></details>
        </div>
        <div>
          <div class="paper97"><strong class="name97">${title}</strong><div></div></div>
          <p role="alert" hidden></p>
          <button type="button" data-export97>${icon('download')}Als ${ext} exportieren</button>
          <p role="status"></p>
          <details class="metrics97"><summary>Testdetails</summary>
            <button type="button" data-miss97>${icon('add')}Fehlklick zählen</button>
            <p aria-live="polite">Zeit und Hilfen siehst du nach dem Export.</p>
          </details>
        </div>
      </div>`).join('')}
    <noscript>Für die interaktiven Projekte brauchst du JavaScript. <a href="#formate96">Zu den Beispieldateien</a></noscript>
    <details class="report97"><summary>Wie wurden die Aufgaben getestet?</summary>
      <p>In der Browser-Simulation gelangen alle neun Exporte bei 320, 390 und 1.280 Pixeln Breite. Die geänderten Inhalte wurden in jeder Datei geprüft. Offen bleibt, wie gut die Aufgaben im Alltag ohne Hilfe gelingen. Es liegen noch keine Ergebnisse aus Tests mit Personen vor.</p>
      <p>Deine Zeit läuft vom Öffnen bis zur Übergabe an den Browser. Hinweise zählen beim Öffnen, Fehlklicks markierst du selbst. Alle Angaben bleiben bis zum Neuladen auf dieser Seite. Ob du die Datei anschließend speicherst, kann die Seite nicht prüfen.</p>
    </details>
  </section>`;
}

function portalHome(request, { browser, windows }, assetRevision, captureVersion) {
  const [current] = portalReleases(browser, windows);
  const planning = supportsPlanning(browser);
  const research = supportsResearch(browser);
  const gallery = supportsGallery(browser);
  const flow = supportsFlow(browser);
  const team = supportsTeam(browser);
  const forms = supportsForms(browser);
  const tools = [
    ['/colors/', 'Colors', 'Farbharmonien entwickeln und Kontraste prüfen.', 'colors'],
    ['/studio/type.html', 'Typostudio', 'Schriftgrößen und Zeilenabstände im Satzbild vergleichen.', 'type'],
    ['/studio/grid.html', 'Rasterstudio', 'Spalten, Stege und Ränder für das Layout abstimmen.', 'grid'],
  ];
  return page(request, 'home', `
  <section class="portal-hero" aria-labelledby="toolkit-title">
    <div class="portal-hero-heading">
      <h1 id="toolkit-title">Kulinna <em>Toolkit</em></h1>
      <p class="toolkit-intro">Schreiben, präsentieren und rechnen. Im Browser oder unter Windows.</p>
    </div>
    <img class="store-mark" src="${assetRoot}apps/documents.svg?v=${assetRevision}" alt="" width="134" height="134">
    <div class="portal-actions">
      ${launchLink(true)}
      ${link(supportsToolkitPreview(browser) ? '#vorschau' : '#werkzeuge', 'Ausprobieren', 'play', 'secondary')}
      ${windows ? windowsLink(windows,'secondary',true) : link(updateRoot, 'Herunterladen', 'download')}
    </div>
  </section>
  ${repairNotice(windows)}
  ${toolFinder(assetRevision, captureVersion, planning, flow, forms)}
  ${planning ? `<section class="store-picks" aria-label="Empfehlungen">
    <h2>Ein Blick in die Apps</h2>
    <div class="store-cards">
      ${[['slides','Present','Eine Folie animieren','present'],['notes','Notes','Notizen verknüpfen','notes'],['writer','Write','Einen Bericht gestalten','write']].map(([key,title,copy,file])=>`<a href="/toolkit/studio/#app=${key}" data-shot="${title}">
      <strong>${title}</strong><span>${copy}</span>
      <img alt="" decoding="async" loading="lazy" src="${assetRoot}apps/${file}.svg?v=${assetRevision}" width="260" height="260"><i aria-hidden="true">${icon('arrow')}</i></a>`).join('')}
    </div>
  </section>` : ''}
  ${projects97()}
  <section class="help89" aria-label="Toolkit-Hilfe">
    <label for="help-query89" hidden>Hilfe und Beispiele durchsuchen</label>
    <input id="help-query89" type="search" aria-label="Hilfe und Beispiele durchsuchen" placeholder="Hilfe und Beispiele durchsuchen" hidden>
    <div id="help-results89" role="status"></div>
    <details class="portal-help" id="geraetewechsel"><summary>Wie übertrage ich meine Daten?</summary>
      <p>Für ein einzelnes Projekt öffne Documents → Projekte → Projektpaket exportieren. Über „Projektpaket importieren“ legst du am Ziel eine neue Kopie an. Externe Originale bleiben auf dem Quellgerät.</p>
      <p>Für das ganze Profil öffne Einstellungen → Konto und Updates → Gerätewechsel. „Direkttransfer (offline)“ erstellt eine .ktransfer-Datei. „ALLE Appdaten Exportieren“ erstellt eine ZIP mit zusätzlichem Windows-Setup. Bewahre beide Formate geschützt auf, sie sind unverschlüsselt.</p>
      <p>Schließe am Zielgerät weitere Toolkit-Fenster. Wähle „Sicherung öffnen“ und die unveränderte .ktransfer-Datei oder ZIP und prüfe vor dem Ersetzen, ob du das richtige Archiv ausgewählt hast. Ab 0.89 kannst du den vorherigen Stand bis zum nächsten Import zurückholen.</p>
    </details>
    <details class="portal-help" id="setup96"><summary>Wann brauche ich das Windows-Setup?</summary>
      <p>Mit dem Windows-Setup installierst du Toolkit auf einem neuen PC oder erneuerst die Programmdateien für Fenster und Taskleiste. Das unsignierte Setup kann eine Windows-Warnung auslösen.</p>
      <p>Ist Toolkit bereits installiert, wähle in den Einstellungen „Nach Updates suchen“. Auf kompatiblen Installationen lädt „Alles speichern und aktualisieren“ die neue Oberfläche. Ältere Windows-Versionen von Toolkit können dafür einmal das Setup brauchen. Im Browser genügt ein Neuladen nach dem Speichern.</p>
    </details>
    <details class="portal-help" id="bildfluss"><summary>Was hilft, wenn die App ruckelt?</summary><p>Unter Einstellungen → Oberfläche → Leistung kannst du ab 0.89 den Bildfluss messen. Wechsle zehn Sekunden zwischen Apps. Vergleiche die Werte auf beiden Geräten bei gleicher Fenstergröße und mit denselben Dokumenten.</p></details>
  </section>
  <div class="portal-guidance">
    ${link('#formate96','Dateiformate vergleichen','file','quiet')}
    ${supportsStarterHelp(browser) ? starterHelp() : ''}
    ${current ? link(updateRoot + '#neu', 'Was ist neu in Toolkit ' + current + '?', 'arrow') : ''}
  </div>
  ${productPreview(browser, assetRevision)}
  ${team ? teamSection() : ''}
  ${flow ? `<section class="portal-lessons" id="sternwarte94" aria-labelledby="project-title94">
    <h2 id="project-title94">Ein Abend in der Sternwarte</h2>
    <nav class="steps95" aria-label="Stationen des Sternwarte-Beispiels">
      <a href="#notiz94">Planung</a><a href="#vorlage95">Gestaltung</a>
      <a href="#kalkulation93">Druckkosten</a><a href="#kommentare92">Korrektur</a>
    </nav>
    <p>Diese Demo simuliert bei jeder Änderung eine neue Übergabe. In der App übernimmt jeder Schritt den Text einmal und behält auf Wunsch den Link zur Quelle.</p>
    <ol class="project94">
      <li id="notiz94">
        <h3>01 · Notes</h3>
        <label for="text94">Was fehlt auf der Einladung?</label>
        <textarea id="text94" rows="2" maxlength="120" readonly>Den stufenlosen Weg zum Eingang einzeichnen</textarea>
        ${link('/toolkit/studio/#app=notes','Notes öffnen','notes','quiet')}
      </li>
      <li id="karte94">
        <h3>02 · Boards</h3>
        <span>Aufgabe vor dem Druck</span>
        <strong data-card94>Den stufenlosen Weg zum Eingang einzeichnen</strong>
        ${link('/toolkit/studio/#app=boards','Boards öffnen','boards','quiet')}
      </li>
      <li id="ablauf94">
        <h3>03 · Flow</h3>
        <span>Nach der Textprüfung</span>
        <strong data-step94>Den stufenlosen Weg zum Eingang einzeichnen</strong>
        ${link('/toolkit/studio/#app=flow','Flow öffnen','flow','quiet')}
      </li>
    </ol>
    <div class="project-controls94" hidden>
      <label><input id="linked94" type="checkbox" checked> Mit der Notiz verknüpfen</label>
      <button type="button" class="portal-link portal-link--quiet" data-reset94>${icon('reset')}Zurücksetzen</button>
    </div>
    <p role="status">Die Beispiele bleiben auf dieser Seite. Die Links öffnen jeweils die App.</p>
  </section>` : ''}
  <section class="portal-lessons" id="vorlage95" aria-labelledby="format-title95">
    <div>
      <h2 id="format-title95">Ein Motiv, drei Formate</h2>
      <p>Vergleiche die Einladung der Sternwarte als Folie, Brief und Animation. Die Druckansicht zeigt, wie das Motiv auf Papier wirkt.</p>
      <div role="group" aria-label="Format der Vorschau" hidden>
        <button type="button" aria-pressed="true" aria-controls="slide95">${icon('browser')}Folie</button>
        <button type="button" aria-pressed="false" aria-controls="letter95">${icon('file')}Brief</button>
        <button type="button" aria-pressed="false" aria-controls="film95">${icon('play')}Animation</button>
      </div>
      <div role="group" aria-label="Ansicht" data-surfaces hidden>
        <button type="button" data-surface="dark" aria-pressed="true">${icon('moon')}Dunkel</button>
        <button type="button" data-surface="light" aria-pressed="false">${icon('sun')}Hell</button>
        <button type="button" data-surface="print" aria-pressed="false">${icon('print')}Druck</button>
      </div>
    </div>
    <div class="stage95" data-current="slide95" data-surface="dark">
      ${observatory95(false)}
      <svg id="letter95" viewBox="0 0 960 1358" role="img" aria-label="Einladung zur offenen Nacht am 12. September 2026 um 20 Uhr am Eingang der Sternwarte">
        <path fill="#fff" d="M0 0H960V1358H0Z"/>
        ${observatory95(false,'letterHead103')}
        <g transform="translate(64 670)" font-family="Inter,sans-serif" fill="#0f1728">
          <text font-size="54" font-weight="700">Einladung zur offenen Nacht</text>
          <text font-size="38" y="106">Liebe Sternfreunde,</text>
          <text font-size="38" y="178">wir öffnen die Kuppel und zeigen euch</text>
          <text font-size="38" y="232">den Nachthimmel durch unser Teleskop.</text>
          <text font-size="38" y="340" font-weight="700">12. September 2026, 20 Uhr</text>
          <text font-size="38" y="394">Treffpunkt am Eingang der Sternwarte</text>
          <text font-size="38" y="534">Euer Team der Sternwarte</text>
        </g>
      </svg>
      ${observatory95(true)}
    </div>
  </section>
  <section class="portal-lessons" id="kalkulation93" aria-labelledby="calc93-heading">
    <div>
      <h2 id="calc93-heading">Was kostet der Druck?</h2>
      <p>Die Sternwarte verkauft gedruckte Karten. Ändere Auflage und Stückpreise. Wie viel bleibt nach dem Druck, wenn alle Karten verkauft werden?</p>
      <p>In Data kannst du auch größere Aufträge vergleichen. Die Beispieltabelle enthält 100.000 Positionen mit Mengen, Preisen und Steuerbeträgen.</p>
      ${link('/muster/druckauftraege.csv','Testtabelle herunterladen (CSV)','download','secondary')}
    </div>
    <div class="calc93-sheet">
      <div class="calc93-fields">
        <label>Stückzahl<input id="count93" inputmode="numeric" value="120" aria-describedby="error93" autocomplete="off"></label>
        <label>Druck netto je Karte in €<input id="price93" inputmode="decimal" value="1,35" aria-describedby="error93" autocomplete="off"></label>
        <label class="sale102">Verkauf netto je Karte in €
        <input id="sale102" inputmode="decimal" value="2,00" aria-describedby="error93" autocomplete="off">
      </label>
        <label>Umsatzsteuer<select id="rate93"><option value="19">19 %</option><option value="7">7 %</option><option value="0">0 %</option></select></label>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <p id="error93" hidden></p>
        <dl id="totals93">
          <div><dt>120 × 1,35 €</dt><dd>162,00 €</dd></div>
          <div><dt>19 % auf 162,00 €</dt><dd>30,78 €</dd></div>
          <div><dt>Druckkosten brutto</dt><dd>192,78 €</dd></div>
        </dl>
      </div>
      <section id="compare102" hidden aria-labelledby="breakdown102">
        <h3 id="breakdown102">Was bleibt vom Verkauf?</h3>
        <dl>
          <div><dt>Einnahmen netto</dt><dd id="sales102"></dd></div>
          <div><dt>Druckkosten netto</dt><dd id="cost102"></dd></div>
          <div><dt>Überschuss vor weiteren Kosten</dt><dd id="delta102"></dd></div>
        </dl>
        <p id="round102"></p>
        <button type="button" id="save102">${icon('download')}Korrigierte CSV herunterladen</button>
      </section>
      <small>Die Umsatzsteuer wird je Position auf volle Cent gerundet.</small>
    </div>
  </section>
  <section class="portal-lessons" id="kommentare92" aria-labelledby="review-title92">
    <div class="review-page100">
      <img width="1080" height="1320" src="/muster/sternwarte-1.webp" loading="lazy" decoding="async" alt="Seite 1 von 2. Einladung „Unter den Sternen“ am 12. September 2026.">
      <a id="treffpunkt100" href="#frage100" aria-label="Haupteingang der Sternwarte · Zum Kommentar auf Seite 1">
        <span>Haupteingang der Sternwarte</span>
        <i aria-hidden="true">${icon('comment')}</i>
      </a>
    </div>
    <div class="review-intro100">
      <h2 id="review-title92">Eine Frage zum Treffpunkt</h2>
      <p>Wähle die blaue Markierung auf der Einladung. Sie führt dich zum Kommentar und von dort zurück zur Textstelle.</p>
    </div>
    <div class="review-body100">
      <a id="frage100" href="#treffpunkt100">
        <span>${icon('comment')} Kulinna Toolkit · Seite 1</span>
        <blockquote>Ist der Haupteingang stufenlos erreichbar? Bitte den barrierefreien Weg ergänzen.</blockquote>
        <span>${icon('enter')} Zur Markierung</span>
      </a>
      <p>Die PDF enthält beide Seiten und den Kommentar.</p>
      <div class="review-actions92">
        ${link('/muster/sternwarte.pdf', 'PDF ansehen', 'arrow', 'primary')}
        ${link('/muster/sternwarte.pdf?download=1', 'PDF herunterladen', 'download', 'secondary')}
      </div>
    </div>
  </section>
  ${formatGuide96()}
  <section class="portal-lessons" id="arbeit91" aria-labelledby="arbeit-title91">
    <h2 id="arbeit-title91">Vom Zitat zur fertigen Arbeit</h2>
    <article class="paper101">
      <h3>Was bleibt nach einer Woche?</h3>
      <p>Nach fünf Minuten half es, den Text erneut zu lesen. Nach einer Woche lag vorn, wer ihn aus dem Gedächtnis wiedergegeben hatte. In der Musterarbeit erfährst du, wie Roediger und Karpicke das untersucht haben.</p>
      <div>
        <a href="/muster/lernen.docx">Word-Datei <small>DOCX</small><span>Formuliere die Lernübung um. Der Seitenumbruch kann sich dabei verschieben.</span></a>
        <a href="/muster/lernen.pdf">Fertige Arbeit <small>PDF</small><span>Vergleiche den festen Umbruch. Beide Literaturangaben stehen auf derselben Seite wie der Text.</span></a>
        <a href="/muster/lernen.ris">Quellenliste <small>RIS</small><span>Öffne beide Studien in References. Hier findest du die DOI und die Zeitschrift zu jeder Quelle.</span></a>
      </div>
    </article>
    <details class="portal-help"><summary>Platons Höhlengleichnis · zwei Seiten mit Fußnoten</summary>
      <p>Importiere die Quelle in References. Füge in Write ein Zitat ein und gib als Fundstelle Buch VII, 514a–516b an. Ergänze das Literaturverzeichnis und wähle „Abgabe prüfen“. Kontrolliere vor dem Export, ob die Fundstelle deine Aussage tatsächlich stützt.</p>
      <p><a href="/muster/platon.ris">Quelle für References</a> · <a href="/muster/platon.docx">Word-Datei</a> · <a href="/muster/platon.pdf">PDF</a></p>
      <p>Vergleiche die Fußnoten beider Seiten. „Der Weg ins Freie“ beginnt nach dem manuellen Seitenumbruch auf Seite zwei.</p>
    </details>
  </section>
  <section class="timing-demo" id="zeitsteuerung" aria-labelledby="timing-title">
    <div>
      <h2 id="timing-title">Zwei Klicks, eine Folie</h2>
      <p>Klicke zweimal schnell auf die Folie. Der Balken für Juni startet, während sich der für Mai noch bewegt. Mit der Leertaste geht es auch.</p>
      <div class="cue-actions104" hidden>
        <button type="button" data-auto104 aria-controls="cue104">
          <span>${icon('play')}Vorführen</span>
          <span hidden>${icon('pause')}Anhalten</span>
          <span hidden>${icon('play')}Fortsetzen</span>
        </button>
        <button type="button" data-replay>${icon('reset')}Neu starten</button>
      </div>
      <label class="cue-setting104" hidden><input type="checkbox" data-still104> Ohne Bewegung</label>
      <p role="status" aria-atomic="true">0 von 2</p>
      <a href="#pptx104">${icon('file')}Was bleibt in PowerPoint?</a>
    </div>
    <button class="timing-slide" id="cue104" type="button" aria-label="Beispielfolie Umsatz, nächste Klickgruppe">
      <strong>Umsatz im Frühjahr ${icon('play')}</strong>
      <span>April · 42.000 €</span><span hidden>Mai · 56.000 €</span><span hidden>Juni · 68.000 €</span>
    </button>
  </section>
  <section class="portal-lessons" aria-labelledby="lessons-title">
    <h2 id="lessons-title">Beispiele zum Ausprobieren</h2>
    ${gallery ? lesson('play','Animationen vergleichen', animationGallery(assetRevision)) : ''}
    ${lesson('grid','Diagramm mit einer Tabelle verbinden', linkedChart(assetRevision))}
    ${lesson('colors','Vorlage an deine Marke anpassen', brandPreview())}
    ${research ? lesson('write','Hausarbeit mit Quellen verfassen', researchGuide()) : ''}
    ${planning ? lesson('boards','Aufgaben auf einem Mini-Board planen', miniBoard()) : ''}
    ${flow ? lesson('flow','Listen mit Flow aufbereiten', flowTemplates(forms)) : ''}
  </section>
  <div class="portal-product-directory">
  <section class="portal-tools" aria-labelledby="artistic-title">
    <h2 id="artistic-title">Kulinna Artistic Tools</h2>
    <ul class="portal-tool-list">
      ${tools.map(([href, name, description, symbol]) => `<li><a href="${href}" data-cursor-link>
        <span class="portal-tool-icon">${icon(symbol)}</span>
        <span class="portal-tool-copy"><strong>${name}</strong><span>${description}</span></span>${icon('arrow')}
      </a></li>`).join('')}
    </ul>
  </section>
  </div>`, assetRevision, 200, supportsToolkitPreview(browser));
}

function portalReleaseNotes(version, index, browser, windows) {
  const platforms = [browser === version && 'Browser', windows === version && 'Windows'].filter(Boolean).join(' und ');
  const id = index === 0 ? 'neu' : 'neu-' + version.replaceAll('.','');
  if (!releaseNotes[version]) return `<section aria-labelledby="${id}">
    <h2 id="${id}">Toolkit ${version} für ${platforms}</h2>
    <p>Der Werkzeugfinder versteht jetzt auch Begriffe wie „Aktenvermerk“ und „Lernzettel“. Eine Starthilfe erklärt, wo du Dateien öffnest und wie du eine Word-Datei speicherst.</p>
    <a href="/#werkzeuge">Passende App finden</a>
  </section>`;
  return `<section aria-labelledby="${id}">
    <h2 id="${id}">Neu in Toolkit ${version} für ${platforms}</h2>${releaseNotes[version](windows,browser)}
  </section>`;
}

// Installer facts apply to these exact releases only. The site switches its
// Windows and browser feeds independently, including during a staged rollout.
const installerFacts = new Map([
  ['0.104.0', {signed:false, bridge:5, publisher:null}],
  ['0.103.0', {signed:false, bridge:5, publisher:null}],
  ['0.102.0', {signed:false, bridge:5, publisher:null}],
  ['0.101.0', {signed:false, bridge:5, publisher:null}],
  ['0.100.0', {signed:false, bridge:5, publisher:null}],
  ['0.99.0', {signed:false, bridge:5, publisher:null}],
]);

async function updatePackageInfo(base, env, version) {
  const facts = installerFacts.get(version);
  if (!facts) return null;
  try {
    const response = await base.fetch(new Request(canonical + '/toolkit/components/v' + version + '/manifest.json'), env);
    if (!response.ok) return null;
    const m = await response.json();
    const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
    const size = value => Number.isSafeInteger(value) && value > 0;
    if (m.version !== version || m.bridge !== facts.bridge || !Array.isArray(m.patches) ||
        !hash(m.htmlSha) || !hash(m.fullSha) || !size(m.fullSize) || m.fullSize > 40 * 1024 ** 2 ||
        !size(m.htmlSize) || m.htmlSize > 80 * 1024 ** 2) return null;
    const sources = new Set();
    for (const patch of m.patches) {
      if (!releaseVersion.test(patch.from) || !hash(patch.sha) || !hash(patch.baseSha) ||
          !size(patch.size) || patch.size >= m.fullSize || sources.has(patch.from)) return null;
      sources.add(patch.from);
    }
    // A missing patch anywhere in this release must not be presented as coverage.
    const expected = ['0.89.1', ...Array.from({length:Number(version.split('.')[1])-81},(_,i) => '0.' + (81+i) + '.0')];
    if (sources.size !== expected.length || !expected.every(v => sources.has(v))) return null;
    return {count:sources.size, bridge:m.bridge};
  } catch {
    // Keep both downloads usable when the manifest is temporarily unavailable.
    return null;
  }
}

function updateGuide(info) {
  return `<section class="update-guide" aria-labelledby="update-heading">
    <h2 id="update-heading">Toolkit schon installiert?</h2>
    <p>Öffne in den Einstellungen „Konto und Updates“.</p>
    <ol class="update-route">
      <li><span>Nach Updates suchen</span>${icon('arrow')}</li>
      <li><span>Speichern &amp; Updaten</span>${icon('arrow')}</li>
      <li><span>Weiterarbeiten</span></li>
    </ol>
    ${info ? `<p>Mit Bridge ${info.bridge} kannst du von ${info.count} Versionen ab 0.81 direkt aktualisieren. Bei einem beschädigten Update lädt Toolkit das vollständige Ersatzpaket.</p>`
       : '<p>Welche Versionen sich direkt aktualisieren lassen, können wir gerade nicht prüfen.</p>'}
    <p>Verlangt Toolkit ein Setup? Dann braucht deine Windows-App einmalig das neue Setup, auch wenn die Oberfläche schon aktuell ist.</p>
  </section>`;
}

function portalUpdates(request, { browser, windows }, assetRevision, info) {
  const installer = installerFacts.get(windows);
  const winDetails = installer
    ? `<p>Windows x64 · Version ${windows}</p>
       <p>Signatur · ${installer.signed ? 'Signiert' : 'Nicht signiert'}</p>
       <p>Herausgeber · ${installer.publisher || 'Für Windows unbekannt'}</p>`
    : repairNotice(windows) || '<p>Setup für Windows mit x64-Prozessor. Für ein Oberflächenupdate wähle in „Konto und Updates“ zuerst „Nach Updates suchen“, dann „Speichern &amp; Updaten“. Das Setup brauchst du für die erste Installation und neue Windows-Funktionen. Windows kann beim unsignierten Setup einen unbekannten Herausgeber melden.</p>';
  const entries = [
    windows && `<li><div><h2>Windows</h2>${winDetails}</div>${windowsLink(windows, 'primary')}</li>`,
    browser && `<li><div><h2>Browser</h2><p>Öffne das Toolkit direkt im Browser. Für eine lokale Kopie lade die HTML-Datei herunter.</p></div>
      <div class="portal-actions">${launchLink()}${link(toolkitAsset(browser, 'kulinna-toolkit.html'), 'HTML-Datei ' + browser, 'file', 'secondary', ' download')}</div></li>`,
  ].filter(Boolean);
  return page(request, 'updates', `<section class="portal-downloads">
    <div class="downloads-title"><h1>Downloads</h1>
      ${portalReleases(browser,windows).length ? link('#neu','Was ist neu?', 'arrow') : ''}</div>
    ${entries.length ? `<ul class="portal-release-list">${entries.join('')}</ul>` : '<p role="status">Die Downloads sind gerade nicht erreichbar.</p>'}
    ${installer ? updateGuide(info) : ''}
    ${link('/#formate96','Dateiformate vergleichen','file','quiet')}
    ${supportsStarterHelp(browser) ? starterHelp() : ''}
    ${portalReleases(browser, windows).map((version,index)=>portalReleaseNotes(version,index,browser,windows)).join('')}
  </section>`, assetRevision, entries.length ? 200 : 503);
}

function portalAsset(request, path, assets) {
  const font = /^(inter400|inter700|montserrat400|brand800)\.woff2$/.exec(path.slice(assetRoot.length));
  if (font && assets[font[1]]) {
    return result(request, Uint8Array.from(atob(assets[font[1]]), c=>c.charCodeAt(0)), 'font/woff2');
  }
  const galleryRoot = assetRoot + 'galerie/';
  if (path.startsWith(galleryRoot)) return galleryAsset(request,path.slice(galleryRoot.length));
  if (path === assetRoot + 'Lernforschung.ris') return researchLibrary(request);
  if (path === assetRoot + 'portal.css') return result(request, assets.css, 'text/css; charset=utf-8');
  if (path === assetRoot + 'motion.mjs') return result(request, assets.motion, 'text/javascript; charset=utf-8');
  if (path === assetRoot + 'toolkit-logo.svg') return result(request, assets.logo, 'image/svg+xml; charset=utf-8');
  if (path === assetRoot + 'write.webp') {
    const bytes = Uint8Array.from(atob(assets.showcase?.write?.screenshot ?? assets.previewBase64), char => char.charCodeAt(0));
    return result(request, bytes, 'image/webp');
  }
  if (path.startsWith(assetRoot + 'apps/')) {
    const app = /^([a-z-]+)\.(webp|svg)$/.exec(path.slice((assetRoot + 'apps/').length));
    if (app && Object.hasOwn(assets.showcase ?? {}, app[1])) {
      const { screenshot, icon } = assets.showcase[app[1]];
      if (app[2] === 'svg') return result(request, icon, 'image/svg+xml; charset=utf-8');
      const bytes = request.method === 'HEAD' ? null : Uint8Array.from(atob(screenshot), char => char.charCodeAt(0));
      return result(request, bytes, 'image/webp');
    }
  }
  return result(request, null, 'text/plain; charset=utf-8', 404);
}

async function currentVersion(loadRelease, env, name) {
  try {
    const response = await loadRelease(new Request(canonical + updateRoot + name + '.json'), env);
    if (!response.ok) return null;
    const { version } = await response.json();
    return typeof version === 'string' && releaseVersion.test(version) ? version : null;
  } catch {
    return null;
  }
}

async function serveToolkitPreview(request, env, version, loadRelease, assets) {
  if (!supportsToolkitPreview(version) || version !== await currentVersion(loadRelease, env, 'browser')) {
    return result(request, 'Vorschau nicht verfügbar.', 'text/plain; charset=utf-8', 404, 'no-store');
  }
  if (supportsOriginalPreview(version)) return serveOriginalPreview(request, env, version, loadRelease, assets);
  const headers = {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-cache',
    'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; frame-src about:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; sandbox allow-scripts",
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  const fixtures = assets.previewModels.replace(/</g, "\\u003c");
  const script = assets.preview.replace(/<\/script/gi, "<\\/script");
  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kulinna Toolkit · Vorschau</title><style>${assets.previewStyles}</style></head>
<body><main id="preview-app"></main>
<script type="application/json" id="preview-models">${fixtures}</script>
<script>${script}</script></body></html>`;
  return new Response(html, {headers});
}

async function serveOriginalPreview(request, env, version, loadRelease, assets) {
  const headers = {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-cache',
    'content-security-policy': "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'unsafe-inline'; connect-src blob: data:; font-src blob: data:; img-src blob: data:; media-src blob: data:; worker-src blob:; frame-src blob: about:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; sandbox allow-scripts allow-forms",
    'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff',
  };
  const source = await Promise.resolve().then(() => loadRelease(
    new Request(canonical + toolkitAsset(version, 'kulinna-toolkit.html'), {method:request.method}), env,
  )).catch(() => null);
  const type = source?.headers.get('content-type')?.split(';',1)[0];
  if (!source?.ok || !['text/html','application/octet-stream'].includes(type)) {
    return result(request,'Vorschau gerade nicht verfügbar.','text/plain; charset=utf-8',503,'no-store');
  }
  if (request.method === 'HEAD') return new Response(null,{headers});
  const prelude = `<script>${assets.previewIndexedDB.replace(/<\/script/gi,"<\\/script")}</script>`;
  return new HTMLRewriter()
    .on('html',{element(el){ el.setAttribute('data-toolkit-website-preview',''); el.setAttribute('data-portal-visuals',''); }})
    .on('head',{element(el){
      el.prepend(prelude + '<script>' + assets.previewBridge + '</script>',{html:true});
      el.append(`<style>${assets.originalPreviewStyles}</style>`,{html:true});
    }})
    .on('[autofocus]',{element(el){ el.removeAttribute('autofocus'); }})
    .on('meta[http-equiv="Content-Security-Policy"]',{element(el){ el.remove(); }})
    .transform(new Response(source.body,{headers}));
}

function websiteSubpage(path) {
  return /^\/(?:login|konto(?:\/|$)|artistic-tools(?:\/|$)|colors(?:\/|$)|studio(?:\/|$)|toolkit\/(?:einstellungen|verbinden))/.test(path);
}

async function addVersionNote(response, env, loadRelease, pathname) {
  if (!response.body || !response.headers.get('content-type')?.startsWith('text/html')) return response;
  const version = await currentVersion(loadRelease, env, 'browser');
  if (!version) return response;
  const html = await response.text();
  let marked = html;
  if (!html.includes('toolkit-subpage-release')) {
    const link = `<a href="${updateRoot}" class="toolkit-subpage-release">Toolkit ${version}</a>`;
    marked = html.includes('</footer>') ? html.replace('</footer>', ` <span aria-hidden="true">·</span> ${link}</footer>`) :
      html.replace('</body>', `<footer style="width:min(94rem,92%);margin:0 auto 1.25rem;font-size:.85rem">${link}</footer></body>`);
  }
  if (/^\/konto\/?$/.test(pathname) && supportsTeam(version)) {
    marked = marked.replace('<h2 id="devices-heading">Verbundene Geräte</h2>',
      '$&<p class="form-help">Das Trennen einer Anmeldung ändert keine lokalen Projektfreigaben. <a href="/#team">Gerät und Freigaben in Team prüfen</a></p>');
  }
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(marked, { status: response.status, headers });
}

function observatory95(moving, header) {
  const width = moving ? 540 : 960;
  const name = header || (moving ? 'film95' : 'slide95');
  return `<svg id="${name}" ${header?'width="960" height="540"':''} viewBox="0 0 ${width} 540" role="img" aria-label="Unter den Sternen. Offene Nacht der Sternwarte am 12. September 2026. Über der Kuppel steht der Mond.">
    <defs>
      <linearGradient id="sky-${name}" x1=".2" y1=".1" x2=".8" y2="1">
        <stop stop-color="#0e1626"/><stop offset=".44" stop-color="#3d2862"/><stop offset=".79" stop-color="#96225f"/><stop offset="1" stop-color="#ee697b"/>
      </linearGradient>
      <pattern id="stars-${name}" width="256" height="210" patternUnits="userSpaceOnUse">
        <path stroke="#ffdef8" stroke-linecap="round" stroke-width="2.4" d="M37 38h0M122 28h0M212 8h0M179 121h0M59 139h0M94 192h0"/>
        <path stroke="white" stroke-linecap="round" d="M70 46h0M141 107h0M181 76h0M102 95h0M148 33h0M217 203h0M211 31h0M20 78h0M139 13h0M6 197h0M208 68h0"/>
      </pattern>
    </defs>
    <path fill="url(#sky-${name})" d="M0 0H960V540H0Z"/>
    <path data-drift95 fill="url(#stars-${name})" d="M-70 0H960V540H-70Z"/>
    <g transform="translate(${width-150} ${moving?285:159})">
      <g data-rise95 fill="#fff9f6">
        <circle r="102" opacity=".09"/><circle r="75" opacity=".15"/><circle r="52"/>
      </g>
    </g>
    <g data-heading103 fill="#fff" font-family="Inter,sans-serif" transform="translate(${moving?32:64} ${moving?48:82})">
      <text fill="#ffd7f1" font-size="${moving?16:21}" letter-spacing="1.5" font-weight="700">STERNWARTE / OFFENE NACHT</text>
      <g data-title95 font-family="Kulinna,Inter,sans-serif" font-size="${moving?60:92}" font-weight="800" letter-spacing=".005em">
        <text y="${moving?72:120}">Unter den</text><text y="${moving?133:213}">Sternen</text>
      </g>
      <text y="${moving?188:279}" font-size="${moving?21:28}">12. September 2026</text>
    </g>
    <g transform="translate(${width-540} 0)">
      <path fill="#44214f" d="M-420 458L-200 407 20 443 150 416 320 468 540 387V540H-420Z"/>
      <path fill="#221a3e" d="M-420 408L-190 482 46 450 75 464 209 436 337 459 540 426V540H-420Z"/>
      <g fill="#0e1626">
        <path d="M-420 472Q-60 512 135 488T540 451V540H-420Z"/>
        <path d="M249 490V416A66 66 0 0 1 381 416V490ZM241 415H389V424H241Z"/>
        <path d="M301 380l61-51 9 10-63 54zM355 331l11-9 12 15-10 9z"/>
      </g>
      <path stroke="#ffc2be" stroke-width="6" d="M265 432v11M279 432v11M293 432v11"/>
      <path stroke="#733f6d" stroke-width="2" fill="none" d="M248 414h135M269 414Q269 358 312 351"/>
    </g>
  </svg>`;
}

function formatGuide96(){
  const rows=[
    ['PDF','PDF','Einladung freigeben','Öffne die PDF und kommentiere den Treffpunkt.','Exportiere die PDF mit Kommentaren. Die Seite bleibt fest, Text fließt beim Bearbeiten nicht wie in Write um.','/muster/sternwarte.pdf?download=1','Einladung','/muster/platon.pdf','Musterarbeit'],
    ['TXT','Code','Programm kopieren','Öffne den Programmtext und passe die Uhrzeiten an.','Speichere die Textdatei. Farben, Bilder und Kommentare aus der Einladung fehlen im reinen Text.','/muster/programm.txt','Programm'],
    ['CSV','Data','Zeiten sortieren','Importiere die Tabelle mit Semikolon als Trennzeichen. Ändere im Editor eine Zeit oder sortiere die Programmpunkte.','Exportiere die Werte als CSV. Formeln, Zellfarben und weitere Tabellenblätter gehen verloren.','/muster/programm.csv','Programm'],
    ['DOCX','Write','Musterarbeit überarbeiten','Öffne die Word-Datei und bearbeite den Text.','Exportiere als DOCX. Andere Schriften können Zeilen und Seiten verschieben. Vergleiche die Seiten mit der PDF.','/muster/platon.docx','Musterarbeit','/muster/platon.pdf','PDF zum Vergleich'],
    ['RIS','References','Quellen austauschen','Importiere die Platon-Quelle und ergänze ihre Angaben.','Exportiere die Quellen als RIS. Die Gestaltung des Literaturverzeichnisses und die Position der Zitate im Text fehlen.','/muster/platon.ris','Platon-Quelle']
  ];
  return `<section class="portal-lessons" id="formate96" aria-labelledby="format-title96">
    <h2 id="format-title96">Welches Dateiformat passt?</h2>
    <p>Vergleiche das Programm der Sternwarte als PDF, Text und Tabelle. Bei der Musterarbeit kannst du die Word-Datei und die fertige PDF nebeneinander öffnen.</p>
    <div class="filter96" hidden>
      <label for="search96">Format, App oder Aufgabe</label>
      <input id="search96" type="search" autocomplete="off" placeholder="z. B. .csv, Write oder Quellen">
      <span role="status"></span>
    </div>
    ${rows.map(([ext,app,action,edit,save,url,label,extra,name],i)=>`<details ${i?'':'open'}>
      <summary><b>${ext}</b> <span>${action}</span> <small>${app}</small>${icon('add')}${icon('minus')}</summary>
      <div><p><strong>Import und Bearbeitung</strong>${edit}</p><p><strong>Export und Grenzen</strong>${save}</p></div>
      <footer><a href="${url}">${label} (${ext}) ${icon('download')}</a>${extra?`<a href="${extra}">${name}${ext==='PDF'?' (PDF)':''} ${icon('download')}</a>`:''}</footer>
    </details>`).join('')}
    <article id="pptx104" tabindex="-1">
      <h3>PPTX · Present und PowerPoint</h3>
      <p>Beim Export nach PowerPoint bleiben die Folienübergänge Überblenden und Schieben erhalten. Fehlt die Unterstützung für Morph, wird die Folie überblendet.</p>
      <p>In der PPTX stehen die drei Balken der Beispielfolie von Anfang an fest. Objektanimationen, einzelne Buchstabeneffekte und ihre Klickzeiten entfallen. Behalte die .kpresent-Datei, wenn du diese Effekte weiter bearbeiten möchtest.</p>
      <a href="#zeitsteuerung">${icon('play')}Klickfolge ausprobieren</a>
    </article>
  </section>`;
}

const schedule96 = [
  ['20.00 Uhr','Einführung unter der Kuppel'],
  ['20.30 Uhr','Sternbilder im Herbsthimmel'],
  ['21.00 Uhr','Blick durch das Teleskop']
];

// Only allocate rows on download. The example uses German decimal separators.
function printOrders93() {
  let index = 0;
  const encoder = new TextEncoder();
  const money = cents => (cents / 100).toFixed(2).replace('.', ',');
  return new ReadableStream({
    pull(controller) {
      let chunk = index ? '' : '\uFEFFAuftrag;Stückzahl;Einzelpreis;Netto;USt (%);USt;Brutto\r\n';
      const end = Math.min(index + 500, 100000);
      while (index < end) {
        const quantity = 120 + index % 151;
        const unit = 135 - index % 41;
        const net = quantity * unit;
        const tax = Math.floor((net * 19 + 50) / 100);
        chunk += [++index, quantity, money(unit), money(net), 19, money(tax), money(net + tax)].join(';') + '\r\n';
      }
      controller.enqueue(encoder.encode(chunk));
      if (index === 100000) controller.close();
    }
  });
}

export function withToolsSite(base, assets, {
  loadRelease = (request, env) => base.fetch(request, env),
} = {}) {
  return { async fetch(request, env, ctx) {
    const { pathname, search } = new URL(request.url);
    const read = request.method === 'GET' || request.method === 'HEAD';
    if (read && (pathname === '/muster/programm.csv' || pathname === '/muster/programm.txt')) {
      const csv = pathname.endsWith('.csv');
      const body = (csv ? '\uFEFFBeginn;Programmpunkt' : 'Sternwarte · Samstag, 12. September 2026')+'\r\n'
        + schedule96.map(row=>row.join(csv?';':' · ')).join('\r\n')+'\r\n';
      return new Response(request.method==='HEAD' ? null : body,{headers:{
        'Content-Type':(csv?'text/csv':'text/plain')+'; charset=utf-8',
        'Content-Disposition':'attachment; filename="'+pathname.slice(8)+'"',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    if (read && pathname === '/muster/druckauftraege.csv') {
      return new Response(request.method==='HEAD' ? null : printOrders93(),{headers:{
        'Content-Type':'text/csv; charset=utf-8',
        'Content-Disposition':'attachment; filename="Druckauftraege.csv"',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    if (read && (pathname === '/muster/sternwarte.pdf' || pathname === '/muster/sternwarte-1.webp')) {
      const pdf = pathname.endsWith('.pdf');
      const disposition = pdf && new URLSearchParams(search).get('download') === '1' ? 'attachment' : 'inline';
      const encoded = assets[pdf ? 'review92' : 'firstPage92'];
      if (!encoded) return new Response(null, {status:404});
      return new Response(request.method==='HEAD' ? null : Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),{headers:{
        'Content-Type':pdf ? 'application/pdf' : 'image/webp',
        'Content-Disposition':disposition+'; filename="'+pathname.slice(8)+'"',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    const work101 = read && /^\/muster\/lernen\.(docx|pdf|ris)$/.exec(pathname);
    if (work101) {
      const ext=work101[1];
      if (ext==='ris') {
        const res=researchLibrary(request,researchPapers.slice(0,2));
        res.headers.set('content-disposition','attachment; filename="Lernen.ris"');
        return res;
      }
      const type=ext==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(assets[ext+'101']),c=>c.charCodeAt(0)),{headers:{
        'Content-Type':type, 'Content-Disposition':'attachment; filename="Lernen.'+ext+'"'
      }});
    }
    const sample = read && /^\/muster\/platon\.(docx|pdf|ris)$/.exec(pathname);
    if (sample) {
      const ext=sample[1];
      const types={docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pdf:'application/pdf',ris:'application/x-research-info-systems'};
      const data=ext==='ris'?'TY  - BOOK\r\nAU  - Platon\r\nTI  - Politeia\r\nN1  - Buch VII, 514a–516b\r\nER  - \r\n':Uint8Array.from(atob(assets[ext+'91']),c=>c.charCodeAt(0));
      return new Response(request.method==='HEAD'?null:data,{headers:{'Content-Type':types[ext],'Content-Disposition':'attachment; filename="Platon.'+ext+'"'}});
    }
    if (read && pathname === '/favicon.ico') return portalAsset(request, assetRoot + 'toolkit-logo.svg', assets);
    if (read && pathname.startsWith(assetRoot)) return portalAsset(request, pathname, assets);
    if (read && pathname.startsWith(previewRoot)) {
      const match = /^v([^/]+)\/$/.exec(pathname.slice(previewRoot.length));
      return serveToolkitPreview(request, env, match?.[1] ?? '', loadRelease, assets);
    }
    if (read && pathname === updateRoot.slice(0, -1)) return Response.redirect(canonical + updateRoot + search, 308);
    const home = pathname === '/' || pathname === '/index.html';
    if (!read || (!home && pathname !== updateRoot)) {
      const response = await base.fetch(request, env, ctx);
      return request.method === 'GET' && websiteSubpage(pathname) ? addVersionNote(response, env, loadRelease, pathname) : response;
    }
    const [browser, windows] = await Promise.all([
      currentVersion(loadRelease, env, 'browser'),
      currentVersion(loadRelease, env, 'windows'),
    ]);
    return home ? portalHome(request, { browser, windows }, assets.revision, assets.captureVersion) : portalUpdates(request, { browser, windows }, assets.revision, await updatePackageInfo(base, env, windows));
  } };
}
