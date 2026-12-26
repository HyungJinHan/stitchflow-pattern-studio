/**
 * 공방 「만드는 것」 칸의 그림 — 관리 페이지에서 칸마다 고른다.
 * 48×48 칸에 선(기본 2.2, 가는 선 1.6)으로만 그리고 색은 currentColor — 낮 · 밤 색을 그대로 따른다.
 * 저장된 설정이 id 를 가리키므로 한 번 쓴 id 는 바꾸지 않는다. 여기 글자열만 HTML 로 그린다(사용자 값은 넣지 않는다).
 */
export interface ShopIconArt {
  id: string;
  name: string;
  svg: string;
}

export const ICON_GROUPS: { name: string; icons: ShopIconArt[] }[] = [
  {
    name: '쓰고 입는 것',
    icons: [
      { id: 'hat', name: '모자', svg: '<path d="M15 29 L17 15 C 18 9, 30 9, 31 15 L33 29"/><path d="M6 33 C 12 26, 36 26, 42 33"/><path stroke-width="1.6" d="M16 24 h16"/>' },
      { id: 'beanie', name: '비니', svg: '<path d="M9 32 C 9 8, 39 8, 39 32"/><rect x="7" y="32" width="34" height="9" rx="3.5"/><circle cx="24" cy="9.5" r="4.5"/><path stroke-width="1.6" d="M14 32 v9 M20.5 32 v9 M27.5 32 v9 M34 32 v9 M18 30 C 18 23, 20 18, 22 15.5 M30 30 C 30 23, 28 18, 26 15.5"/>' },
      { id: 'bonnet', name: '보닛', svg: '<path d="M12 27 C 8 8, 40 8, 36 27 C 30 22, 18 22, 12 27 Z"/><path d="M12 27 C 14 35, 20 37, 24 37 C 28 37, 34 35, 36 27"/><path stroke-width="1.6" d="M24 37 C 18 34, 16 42, 24 38 C 32 42, 30 34, 24 37 M22.5 39 L20 45 M25.5 39 L28 45 M15 19 C 21 15.5, 27 15.5, 33 19"/>' },
      { id: 'scarf', name: '목도리', svg: '<path d="M9 12 C 9 5, 39 5, 39 12 C 39 21, 9 21, 9 12 Z"/><path d="M15 18 L12 37 H22 L25 19"/><path d="M27 18.8 L30 32 H39 L34 17"/><path stroke-width="1.6" d="M14 25 h10 M13 31 h10 M29.5 26 h7.5 M13.5 37 v4.5 M17 37 v4.5 M20.5 37 v4.5 M31.5 32 v4.5 M34.5 32 v4.5 M37.5 32 v4.5 M15 11.5 q 9 4 18 0"/>' },
      { id: 'glove', name: '장갑', svg: '<path d="M15 35 V17 C 15 5, 31 5, 31 17 V22 C 33 17, 40 18, 38.5 24 C 37 29, 33 30, 31 35 Z"/><rect x="13" y="35" width="20" height="8" rx="2.5"/><path stroke-width="1.6" d="M18 35 v8 M23 35 v8 M28 35 v8"/>' },
      { id: 'sock', name: '양말', svg: '<path d="M18 13 V26 C 18 29, 9 32, 9 37 C 9 43, 17 43, 21 41 L 31 34 C 33 32, 33 30, 33 27 V13"/><rect x="16" y="6" width="19" height="7" rx="2.5"/><path stroke-width="1.6" d="M18 19 h15 M25 38.5 C 23 34, 27 29, 33 29 M12 32.5 C 16 34, 17 38, 16 42"/>' },
      { id: 'cloth', name: '옷', svg: '<path d="M18 9 L8 14 L4.5 28 L11 30 L14 22 V40 H34 V22 L37 30 L43.5 28 L40 14 L30 9 C 28 14, 20 14, 18 9 Z"/><path stroke-width="1.6" d="M14 35.5 h20 M20 21 l4 4 l4 -4 M20 27 l4 4 l4 -4"/>' },
      { id: 'vest', name: '조끼', svg: '<path d="M16 7 C 16 13, 14 17, 11 20 V41 H37 V20 C 34 17, 32 13, 32 7 H28 L24 18 L20 7 Z"/><path stroke-width="1.6" d="M24 18 V41 M11 36 h26 M17 26 l2.5 2.5 l-2.5 2.5 l-2.5 -2.5 Z M31 26 l2.5 2.5 l-2.5 2.5 l-2.5 -2.5 Z"/>' },
      { id: 'dress', name: '원피스', svg: '<path d="M17 6 V11 C 17 14, 15 16, 15 18 L18 22 L9 41 H39 L30 22 L33 18 C 33 16, 31 14, 31 11 V6 C 29 12, 19 12, 17 6 Z"/><path stroke-width="1.6" d="M18 22 h12 M14.5 30 h19 M11 37 l3.2 -3 l3.3 3 l3.2 -3 l3.3 3 l3.2 -3 l3.3 3 l3.2 -3 l3.3 3"/>' },
      { id: 'shawl', name: '숄', svg: '<path d="M4 11 H44 L24 39 Z"/><path stroke-width="1.6" d="M11 17 h26 M15.5 23.5 h17 M20 30 h8 M8 17 l-2 4 M13 24 l-2 4 M18 31 l-2 4 M24 39 v5 M40 17 l2 4 M35 24 l2 4 M30 31 l2 4"/>' },
      { id: 'shoes', name: '아기 신발', svg: '<path d="M7 17 C 7 13, 21 13, 21 17 V25 C 28 26, 41 26, 41 34 C 41 38, 38 39, 35 39 H11 C 8 39, 7 37, 7 34 Z"/><path stroke-width="1.6" d="M7 22 h14 M8 34 h32 M21 25 C 22 21, 28 20, 27 25 C 26 29, 22 28, 21 25 M27 25 C 30 20, 35 23, 33 26"/>' },
    ],
  },
  {
    name: '가방',
    icons: [
      { id: 'bag', name: '가방', svg: '<path d="M15 18 C 15 6, 33 6, 33 18"/><rect x="9" y="17" width="30" height="24" rx="5"/><path stroke-width="1.6" d="M9 25 h30 M9 33 h30 M17 17 v24 M24 17 v24 M31 17 v24"/>' },
      { id: 'netbag', name: '네트백', svg: '<path d="M10 18 C 8 34, 13 43, 24 43 C 35 43, 40 34, 38 18 Z"/><path d="M14 18 C 14 3, 34 3, 34 18"/><path stroke-width="1.6" d="M9.6 25 L16 18 M10.5 34 L25 18 M15 41 L34 18 M24.5 43 L38.5 26 M38.4 25 L32 18 M37.5 34 L23 18 M33 41 L14 18 M23.5 43 L9.5 26"/>' },
      { id: 'pouch', name: '파우치', svg: '<path d="M8 17 H40 L42 36 C 42 39, 40 41, 37 41 H11 C 8 41, 6 39, 6 36 Z"/><path d="M8 17 C 8 12, 10 11, 13 11 H35 C 38 11, 40 12, 40 17"/><path stroke-width="1.6" d="M36 17 v6 M34.5 23 h3 v4 h-3 Z M12 30 l4 -4 l4 4 l4 -4 l4 4 M12 36 l4 -4 l4 4 l4 -4 l4 4"/>' },
      { id: 'phone', name: '휴대폰 가방', svg: '<rect x="12" y="20" width="18" height="24" rx="4"/><path d="M12 25 L21 32 L30 25"/><circle fill="currentColor" stroke="none" cx="21" cy="32" r="2"/><path stroke-width="1.6" d="M16 38 h10"/><path d="M12 24 C 5 8, 20 3, 30 5 C 43 8, 42 20, 30 25"/>' },
      { id: 'bottle', name: '물병 가방', svg: '<path d="M16 19 H32 V39 C 32 42, 30 43, 28 43 H20 C 18 43, 16 42, 16 39 Z"/><path d="M19 19 V13 H29 V19"/><rect x="20" y="8" width="8" height="5" rx="1.5"/><path stroke-width="1.6" d="M16 26 h16 M16 31 h16 M16 36 h16 M32 20 C 43 16, 41 4, 30 6"/>' },
      { id: 'basket', name: '바구니', svg: '<path d="M7 20 H41 L37 38 C 36.5 40, 35 41, 33 41 H15 C 13 41, 11.5 40, 11 38 Z"/><path d="M13 20 C 13 4, 35 4, 35 20"/><path stroke-width="1.6" d="M9 27 h30 M10.5 34 h27 M17 20 l1.5 21 M24 20 v21 M31 20 l-1.5 21"/>' },
    ],
  },
  {
    name: '인형',
    icons: [
      { id: 'doll', name: '인형', svg: '<path d="M18 14 C 15 2, 21 2, 21 13 M30 14 C 33 2, 27 2, 27 13"/><circle cx="24" cy="24" r="11"/><circle fill="currentColor" stroke="none" cx="20" cy="23" r="1.2"/><circle fill="currentColor" stroke="none" cx="28" cy="23" r="1.2"/><path d="M22 28 q 2 1.6 4 0"/><path d="M17 33 C 14 44, 34 44, 31 33"/>' },
      { id: 'bear', name: '곰', svg: '<circle cx="13.5" cy="13.5" r="5.5"/><circle cx="34.5" cy="13.5" r="5.5"/><path d="M24 10 C 36 10, 41 18, 41 26 C 41 36, 33 41, 24 41 C 15 41, 7 36, 7 26 C 7 18, 12 10, 24 10 Z" fill="var(--paper, #fff)"/><circle fill="currentColor" stroke="none" cx="17" cy="23" r="1.7"/><circle fill="currentColor" stroke="none" cx="31" cy="23" r="1.7"/><ellipse stroke-width="1.6" cx="24" cy="31" rx="7" ry="5.5"/><circle fill="currentColor" stroke="none" cx="24" cy="28.6" r="1.8"/><path stroke-width="1.6" d="M24 30 v2.5"/>' },
      { id: 'cat', name: '고양이', svg: '<path d="M9 23 L10 7 L19 13 C 22 12, 26 12, 29 13 L38 7 L39 23 C 42 34, 33 41, 24 41 C 15 41, 6 34, 9 23 Z"/><circle fill="currentColor" stroke="none" cx="17.5" cy="25" r="1.7"/><circle fill="currentColor" stroke="none" cx="30.5" cy="25" r="1.7"/><path stroke-width="1.6" d="M21 31 q 1.5 2.5 3 0 q 1.5 2.5 3 0 M24 29 v2 M4 28 l8 1 M5 34 l7.5 -1.5 M44 28 l-8 1 M43 34 l-7.5 -1.5"/>' },
      { id: 'chick', name: '병아리', svg: '<circle cx="24" cy="26" r="16"/><path d="M21 10 C 20 6, 23 4, 24 9 C 25 4, 28 6, 27 10"/><circle fill="currentColor" stroke="none" cx="17.5" cy="22" r="1.7"/><circle fill="currentColor" stroke="none" cx="30.5" cy="22" r="1.7"/><path d="M20.5 26.5 L24 24 L27.5 26.5 L24 29.5 Z"/><path stroke-width="1.6" d="M8.5 28 C 13 28, 14 33, 11.5 36 M39.5 28 C 35 28, 34 33, 36.5 36 M19 42 v3 M29 42 v3"/>' },
    ],
  },
  {
    name: '생활용품',
    icons: [
      { id: 'life', name: '생활용품', svg: '<path d="M5 20 H25 V34 C 25 37, 23 39, 20 39 H10 C 7 39, 5 37, 5 34 Z"/><path d="M25 23 C 33 22, 33 34, 25 33"/><path d="M2.5 43.5 H34"/><path stroke-width="1.6" d="M5 30 l3.3 -3.5 l3.4 3.5 l3.3 -3.5 l3.3 3.5 l3.4 -3.5 l3.3 3.5"/><circle cx="37.0" cy="6.7" r="3.8"/><circle cx="42.5" cy="10.7" r="3.8"/><circle cx="40.4" cy="17.2" r="3.8"/><circle cx="33.6" cy="17.2" r="3.8"/><circle cx="31.5" cy="10.7" r="3.8"/><circle fill="currentColor" stroke="none" cx="37" cy="12.5" r="2.1"/>' },
      { id: 'home', name: '컵받침', svg: '<circle cx="24" cy="24" r="16"/><circle stroke-width="1.6" stroke-dasharray="2.5 3" cx="24" cy="24" r="10.5"/><circle stroke-width="1.6" stroke-dasharray="2.5 3" cx="24" cy="24" r="5"/>' },
      { id: 'cup', name: '컵 홀더', svg: '<path d="M12 11 H36 L33 43 H15 Z"/><path d="M10 6 H38 V11 H10 Z"/><path d="M12.8 19 H35.2 M14.2 33 H33.8"/><path stroke-width="1.6" d="M13.5 26 l4 -4 l4 4 l4 -4 l4 4 l4.5 -4 M14 31 l4 -4 l4 4 l4 -4 l4 4 l4 -4"/>' },
      { id: 'scrub', name: '수세미', svg: '<circle cx="24.0" cy="14.5" r="5"/><circle cx="32.1" cy="17.9" r="5"/><circle cx="35.5" cy="26.0" r="5"/><circle cx="32.1" cy="34.1" r="5"/><circle cx="24.0" cy="37.5" r="5"/><circle cx="15.9" cy="34.1" r="5"/><circle cx="12.5" cy="26.0" r="5"/><circle cx="15.9" cy="17.9" r="5"/><circle stroke-width="1.6" stroke-dasharray="2.5 3" cx="24" cy="26" r="5"/><path d="M24 9.5 C 19 3, 29 3, 24 9.5"/>' },
      { id: 'trivet', name: '냄비받침', svg: '<path d="M24 9 L37 16.5 V31.5 L24 39 L11 31.5 V16.5 Z"/><path stroke-width="1.6" d="M24 15 L31.8 19.5 V28.5 L24 33 L16.2 28.5 V19.5 Z M24 20 L27.5 22 V26 L24 28 L20.5 26 V22 Z"/><path d="M24 9 C 19 2, 29 2, 24 9"/>' },
      { id: 'oven', name: '주방 장갑', svg: '<path d="M14 34 V17 C 14 4, 33 4, 33 17 V21 C 35 15, 43 17, 41 23 C 39.5 28, 35 29, 33 34 Z"/><path d="M12 34 H35 V42 H12 Z"/><path stroke-width="1.6" d="M35 38 C 40 36, 41 43, 35 41 M23.5 27 C 17 22, 18 16, 23.5 19 C 29 16, 30 22, 23.5 27 Z"/>' },
      { id: 'teapot', name: '주전자 덮개', svg: '<path d="M12 40 V26 C 12 10, 34 10, 34 26 V40 Z"/><path d="M34 34 C 42 33, 39 24, 45 22 M12 23 C 3 20, 2 36, 12 35"/><circle cx="23" cy="10.5" r="3.5"/><path stroke-width="1.6" d="M12 35 h22 M12 29 l3.7 -4 l3.6 4 l3.7 -4 l3.7 4 l3.6 -4 l3.7 4"/>' },
      { id: 'towel', name: '행주', svg: '<path d="M12 11 H36 V41 H12 Z"/><path d="M5 11 H43"/><circle cx="5" cy="11" r="1.6"/><circle cx="43" cy="11" r="1.6"/><path stroke-width="1.6" d="M12 32 h24 M12 36 h24 M18 18 h12 M18 23 h12"/>' },
      { id: 'soap', name: '비누망', svg: '<path d="M15 16 C 6 24, 8 42, 24 42 C 40 42, 42 24, 33 16 Z"/><path d="M15 16 C 17 12, 14 9, 13 6 C 20 9, 28 9, 35 6 C 34 9, 31 12, 33 16"/><path stroke-width="1.6" d="M14 14.5 C 20 17, 28 17, 34 14.5 M34 15 C 41 16, 42 10, 38 9"/><rect stroke-width="1.6" x="16" y="25" width="16" height="10" rx="4"/>' },
      { id: 'tissue', name: '휴지 케이스', svg: '<path d="M6 20 H42 V40 H6 Z"/><path d="M15 20 C 17 14, 14 10, 18 6 C 21 9, 25 5, 29 8 C 33 11, 31 15, 33 20"/><path stroke-width="1.6" d="M6 26 h36 M11 36 l4.3 -5 l4.3 5 l4.4 -5 l4.4 5 l4.3 -5 l4.3 5"/>' },
      { id: 'glasses', name: '안경집', svg: '<path d="M5 26 C 5 22, 7 20, 11 20 H37 C 41 20, 43 22, 43 26 V34 C 43 38, 41 40, 37 40 H11 C 7 40, 5 38, 5 34 Z"/><circle cx="17" cy="13" r="6"/><circle cx="31" cy="13" r="6"/><path d="M23 12 q 1 -1.5 2 0"/><path d="M5 26 C 5 22, 7 20, 11 20 H37 C 41 20, 43 22, 43 26 V34 C 43 38, 41 40, 37 40 H11 C 7 40, 5 38, 5 34 Z" fill="var(--paper, #fff)"/><path stroke-width="1.6" d="M12 33 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4"/>' },
      { id: 'bookmark', name: '책갈피', svg: '<path d="M15 5 H33 V34 L24 28 L15 34 Z"/><circle cx="24" cy="15" r="4.5"/><circle fill="currentColor" stroke="none" cx="24" cy="15" r="1.6"/><path stroke-width="1.6" d="M24 28 V37 M20.5 44 L22 37 H26 L27.5 44 M24 38 v6"/>' },
      { id: 'stool', name: '방석', svg: '<ellipse cx="24" cy="17" rx="18" ry="8"/><path d="M6 17 V22 C 6 33, 42 33, 42 22 V17"/><path stroke-width="1.6" d="M12 29 L9 43 M36 29 L39 43 M24 30.5 V43"/><ellipse stroke-width="1.6" stroke-dasharray="2.5 3" cx="24" cy="17" rx="10" ry="4"/>' },
    ],
  },
  {
    name: '애완용품',
    icons: [
      { id: 'pet', name: '애완용품', svg: '<path d="M24 26 C 31 26, 38 34, 35.5 39.5 C 33 44, 28 41, 24 41 C 20 41, 15 44, 12.5 39.5 C 10 34, 17 26, 24 26 Z"/><ellipse cx="8.5" cy="23" rx="4" ry="5.3" transform="rotate(-22 8.5 23)"/><ellipse cx="18" cy="13" rx="4.3" ry="6" transform="rotate(-8 18 13)"/><ellipse cx="30" cy="13" rx="4.3" ry="6" transform="rotate(8 30 13)"/><ellipse cx="39.5" cy="23" rx="4" ry="5.3" transform="rotate(22 39.5 23)"/>' },
      { id: 'pet-dog', name: '강아지', svg: '<path d="M13 14 C 16 7, 32 7, 35 14 C 38 20, 37 28, 36 31 C 34 39, 29 42, 24 42 C 19 42, 14 39, 12 31 C 11 28, 10 20, 13 14 Z"/><path d="M14 12 C 6 10, 3 17, 5 25 C 6 30, 11 30, 12 25 M34 12 C 42 10, 45 17, 43 25 C 42 30, 37 30, 36 25"/><circle fill="currentColor" stroke="none" cx="18.5" cy="22" r="1.7"/><circle fill="currentColor" stroke="none" cx="29.5" cy="22" r="1.7"/><ellipse fill="currentColor" stroke="none" cx="24" cy="28.5" rx="2.8" ry="2.1"/><path stroke-width="1.6" d="M24 30.5 v2.5 M19.5 33 q 2.3 3 4.5 0 q 2.2 3 4.5 0"/>' },
      { id: 'pet-cloth', name: '강아지 옷', svg: '<path d="M8 21 C 8 15, 12 13, 17 13 H35 C 40 13, 42 16, 42 21 V33 H8 Z"/><path d="M8 21 L3.5 17 L7 11 L14 13.5 M12 33 V41 H19 V33 M31 33 V41 H38 V33"/><path stroke-width="1.6" d="M8 28.5 h34 M14 21.5 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3"/>' },
      { id: 'pet-scarf', name: '스카프', svg: '<path d="M5 12 C 14 18, 34 18, 43 12 L41 19 C 38 28, 30 37, 24 42 C 18 37, 10 28, 7 19 Z"/><path stroke-width="1.6" d="M7 19 C 16 24, 32 24, 41 19"/><g transform="translate(24 30) scale(0.62)"><path fill="currentColor" stroke="none" d="M0 -1 C 4 -1, 8 5, 6 8 C 4 10.5, 2 8.5, 0 8.5 C -2 8.5, -4 10.5, -6 8 C -8 5, -4 -1, 0 -1 Z"/><ellipse fill="currentColor" stroke="none" cx="-7.5" cy="-1.5" rx="2.2" ry="3"/><ellipse fill="currentColor" stroke="none" cx="-2.8" cy="-6" rx="2.2" ry="3.1"/><ellipse fill="currentColor" stroke="none" cx="2.8" cy="-6" rx="2.2" ry="3.1"/><ellipse fill="currentColor" stroke="none" cx="7.5" cy="-1.5" rx="2.2" ry="3"/></g>' },
      { id: 'pet-leash', name: '목줄', svg: '<ellipse cx="17" cy="33" rx="13" ry="9"/><ellipse stroke-width="1.6" cx="17" cy="32" rx="8.5" ry="5"/><path d="M29 29 C 38 27, 30 14, 37 11"/><path d="M36 11 C 33 4, 44 2, 45 8 C 45.5 13, 39 15, 36 11 Z"/><circle fill="currentColor" stroke="none" cx="17" cy="44" r="2.4"/>' },
      { id: 'pet-bone', name: '뼈다귀', svg: '<path d="M15 20 L28 33 C 25 40, 33 44, 36 38 C 42 36, 39 27, 32 29 L19 16 C 22 9, 14 4, 11 10 C 5 12, 8 22, 15 20 Z"/><path stroke-width="1.6" d="M17.5 22.5 l4 -4 M21.5 26.5 l4 -4 M25.5 30.5 l4 -4"/>' },
      { id: 'pet-ball', name: '장난감 공', svg: '<circle cx="21" cy="29" r="14"/><path stroke-width="1.6" d="M8 24.5 C 15 30, 27 30, 34 24.5 M8 33 C 15 38, 27 38, 34 33 M21 15 C 16 23, 16 35, 21 43"/><path d="M30 18 C 32 9, 38 12, 41 5"/><circle fill="currentColor" stroke="none" cx="41.5" cy="5" r="2.2"/>' },
      { id: 'pet-fish', name: '물고기 장난감', svg: '<path d="M4 25 C 10 12, 25 12, 33 24 L43 15 C 41 22, 41 28, 43 35 L33 26 C 25 38, 10 38, 4 25 Z"/><circle fill="currentColor" stroke="none" cx="12" cy="23" r="1.8"/><path stroke-width="1.6" d="M17.5 17 C 20 22, 20 28, 17.5 33 M23 20 q 3 2.3 0 4.6 q 3 2.3 0 4.6 M28 22.5 q 2 2 0 4.5"/>' },
      { id: 'pet-bed', name: '애완 방석', svg: '<ellipse cx="24" cy="23" rx="20" ry="11"/><ellipse stroke-width="1.6" stroke-dasharray="2.5 3" cx="24" cy="22" rx="13" ry="6"/><path d="M4 23 V31 C 4 45, 44 45, 44 31 V23"/><path stroke-width="1.6" d="M10 31 v6 M17 33.5 v7 M24 34 v7.5 M31 33.5 v7 M38 31 v6"/>' },
      { id: 'pet-bowl', name: '밥그릇 매트', svg: '<path d="M12 19 H36 L40 34 H8 Z"/><ellipse cx="24" cy="19" rx="12" ry="4" fill="var(--paper, #fff)"/><path d="M3 41 H45"/><path stroke-width="1.6" d="M6 41 v3.5 M12 41 v3.5 M18 41 v3.5 M24 41 v3.5 M30 41 v3.5 M36 41 v3.5 M42 41 v3.5"/><g transform="translate(24 28) scale(0.5)"><path fill="currentColor" stroke="none" d="M0 -1 C 4 -1, 8 5, 6 8 C 4 10.5, 2 8.5, 0 8.5 C -2 8.5, -4 10.5, -6 8 C -8 5, -4 -1, 0 -1 Z"/><ellipse fill="currentColor" stroke="none" cx="-7.5" cy="-1.5" rx="2.2" ry="3"/><ellipse fill="currentColor" stroke="none" cx="-2.8" cy="-6" rx="2.2" ry="3.1"/><ellipse fill="currentColor" stroke="none" cx="2.8" cy="-6" rx="2.2" ry="3.1"/><ellipse fill="currentColor" stroke="none" cx="7.5" cy="-1.5" rx="2.2" ry="3"/></g>' },
      { id: 'pet-house', name: '애완 집', svg: '<path d="M6 22 L24 6 L42 22"/><path d="M10 19 V42 H38 V19"/><path d="M17 42 V33 C 17 24, 31 24, 31 33 V42"/><path stroke-width="1.6" d="M10 26 h7 M10 34 h6 M31 26 h7 M32 34 h6"/><circle fill="currentColor" stroke="none" cx="24" cy="17.5" r="2"/>' },
    ],
  },
  {
    name: '집 꾸미기',
    icons: [
      { id: 'blanket', name: '담요', svg: '<rect x="7" y="9" width="34" height="30" rx="4"/><path stroke-width="1.6" d="M7 18 l5.7 -5 l5.7 5 l5.6 -5 l5.7 5 l5.6 -5 l5.7 5"/><path stroke-width="1.6" d="M7 27 l5.7 -5 l5.7 5 l5.6 -5 l5.7 5 l5.6 -5 l5.7 5"/><path stroke-width="1.6" d="M11 39 v4 M17 39 v4 M23 39 v4 M29 39 v4 M35 39 v4"/>' },
      { id: 'cushion', name: '쿠션', svg: '<path d="M9 9 C 18 12, 30 12, 39 9 C 36 18, 36 30, 39 39 C 30 36, 18 36, 9 39 C 12 30, 12 18, 9 9 Z"/><circle cx="24" cy="24" r="3"/><circle stroke-width="1.6" stroke-dasharray="2.5 3" cx="24" cy="24" r="8"/>' },
      { id: 'granny', name: '그래니 스퀘어', svg: '<rect x="7" y="7" width="34" height="34" rx="4"/><rect stroke-width="1.6" stroke-dasharray="2.5 3" x="13" y="13" width="22" height="22" rx="3"/><circle cx="24" cy="20" r="3"/><circle cx="28" cy="24" r="3"/><circle cx="24" cy="28" r="3"/><circle cx="20" cy="24" r="3"/>' },
      { id: 'rug', name: '러그', svg: '<ellipse cx="24" cy="25" rx="20" ry="13"/><ellipse stroke-width="1.6" stroke-dasharray="2.5 3" cx="24" cy="25" rx="14" ry="8.5"/><ellipse stroke-width="1.6" cx="24" cy="25" rx="7.5" ry="4"/><path stroke-width="1.6" d="M4.5 21 l-2.5 -2 M4.5 29 l-2.5 2 M43.5 21 l2.5 -2 M43.5 29 l2.5 2"/>' },
      { id: 'pot', name: '화분', svg: '<path d="M13 29 H35 L32.5 43 H15.5 Z"/><path d="M11 24 H37 V29 H11 Z"/><path d="M24 24 V12 M24 18 C 16 19, 12 14, 11 8 C 18 7, 23 11, 24 18 M24 15 C 30 16, 35 12, 36 5 C 29 4, 25 8, 24 15"/><path stroke-width="1.6" d="M15 36 l3 -3 l3 3 l3 -3 l3 3 l3 -3 l3 3"/>' },
      { id: 'cactus', name: '선인장', svg: '<path d="M18 32 V13 C 18 5, 30 5, 30 13 V32"/><path d="M18 26 H14 C 10 26, 9 23, 9 18 M30 22 H34 C 38 22, 39 19, 39 14"/><path d="M12 32 H36 L33.5 44 H14.5 Z"/><path stroke-width="1.6" d="M24 11 v3 M21.5 18 v3 M26.5 18 v3 M24 25 v3"/>' },
      { id: 'garland', name: '가랜드', svg: '<path d="M3 10 C 14 17, 34 17, 45 10"/><path d="M7 12.5 L17 15 L10.5 28 Z M19 15.2 H29 L24 29 Z M31 15 L41 12.5 L37.5 28 Z"/><path stroke-width="1.6" d="M10.5 28 v6 M24 29 v7 M37.5 28 v6"/><circle fill="currentColor" stroke="none" cx="10.5" cy="36" r="2"/><circle fill="currentColor" stroke="none" cx="24" cy="38" r="2"/><circle fill="currentColor" stroke="none" cx="37.5" cy="36" r="2"/>' },
    ],
  },
  {
    name: '장식',
    icons: [
      { id: 'keyring', name: '키링', svg: '<circle cx="24" cy="8" r="4.5"/><path stroke-width="1.6" d="M24 12.5 v8"/><circle cx="24" cy="25" r="4.2"/><circle cx="30.7" cy="29.8" r="4.2"/><circle cx="28.1" cy="37.7" r="4.2"/><circle cx="19.9" cy="37.7" r="4.2"/><circle cx="17.3" cy="29.8" r="4.2"/><circle fill="currentColor" stroke="none" cx="24" cy="32" r="2.6"/>' },
      { id: 'hairpin', name: '머리핀', svg: '<path d="M7 34 L41 27 C 45 26, 45 32, 41 33 L9 40 C 4 41, 3 35, 7 34 Z"/><circle cx="23.0" cy="11.0" r="4.2"/><circle cx="28.7" cy="15.1" r="4.2"/><circle cx="26.5" cy="21.9" r="4.2"/><circle cx="19.5" cy="21.9" r="4.2"/><circle cx="17.3" cy="15.1" r="4.2"/><circle fill="currentColor" stroke="none" cx="23" cy="17" r="2.2"/>' },
      { id: 'scrunchie', name: '머리끈', svg: '<path d="M24 6 C 28 3, 33 6, 33 10 C 38 9, 42 14, 39 18 C 44 21, 43 27, 39 29 C 41 34, 37 39, 32 38 C 31 43, 25 44, 23 40 C 18 43, 13 40, 13 36 C 8 36, 5 31, 8 27 C 4 23, 6 17, 10 16 C 9 11, 14 7, 18 9 C 19 5, 23 4, 24 6 Z"/><circle cx="24" cy="23.5" r="7.5"/><path stroke-width="1.6" d="M24 9 v3.5 M34.5 16 l-3 2 M34 32 l-3 -2.5 M22 37 l.5 -3.5 M13 28 l3 -1 M15 14.5 l2.5 2.5"/>' },
      { id: 'ribbon', name: '리본', svg: '<path d="M20 19 C 14 10, 5 10, 6 20 C 6 30, 14 30, 20 24 M28 19 C 34 10, 43 10, 42 20 C 42 30, 34 30, 28 24"/><rect x="19.5" y="17" width="9" height="9" rx="3"/><path d="M21 26 L14 41 L20 38 L23.5 27 M27 26 L34 41 L28 38 L24.5 27"/><path stroke-width="1.6" d="M11 18 l6 3 M37 18 l-6 3"/>' },
      { id: 'flower', name: '꽃', svg: '<circle cx="24" cy="9" r="4.6"/><circle cx="31" cy="14" r="4.6"/><circle cx="28.4" cy="22" r="4.6"/><circle cx="19.6" cy="22" r="4.6"/><circle cx="17" cy="14" r="4.6"/><circle fill="currentColor" stroke="none" cx="24" cy="16" r="2.6"/><path d="M24 27 V44"/><path d="M24 39 C 17 39, 14 35, 13 31 C 19 31, 23 34, 24 39 Z"/>' },
      { id: 'tulip', name: '튤립', svg: '<path d="M24 26 C 14 26, 13 18, 15 7 L20 12 L24 5 L28 12 L33 7 C 35 18, 34 26, 24 26 Z"/><path d="M24 26 V44 M24 42 C 14 41, 12 34, 12 29 C 19 30, 23 35, 24 42 M24 42 C 34 41, 36 34, 36 29 C 29 30, 25 35, 24 42"/>' },
      { id: 'heart', name: '하트', svg: '<path d="M24 41 C 8 30, 4 22, 7 14 C 10 7, 20 7, 24 15 C 28 7, 38 7, 41 14 C 44 22, 40 30, 24 41 Z"/><path stroke-width="1.6" stroke-dasharray="2.5 3" d="M24 34.5 C 13.5 27, 11 21, 12.5 16.5 C 14.5 12, 21 13, 24 20 C 27 13, 33.5 12, 35.5 16.5 C 37 21, 34.5 27, 24 34.5 Z"/>' },
      { id: 'star', name: '별', svg: '<path d="M24 5 L29.6 17 L43 18.7 L33.2 28 L35.7 41.3 L24 34.8 L12.3 41.3 L14.8 28 L5 18.7 L18.4 17 Z"/><path stroke-width="1.6" d="M24 13 V24 M24 24 L35 21 M24 24 L30.5 33.5 M24 24 L17.5 33.5 M24 24 L13 21"/>' },
      { id: 'berry', name: '딸기', svg: '<path d="M24 43 C 12 37, 7 27, 10 18 C 12 13, 19 13, 24 16 C 29 13, 36 13, 38 18 C 41 27, 36 37, 24 43 Z"/><path d="M24 16 C 20 9, 14 10, 13 13 M24 16 C 28 9, 34 10, 35 13 M24 16 V6"/><path stroke-width="1.6" d="M17 23 v2.5 M24 22 v2.5 M31 23 v2.5 M20.5 30 v2.5 M27.5 30 v2.5 M24 36 v2"/>' },
      { id: 'tree', name: '트리', svg: '<path d="M24 7 L33 19 H29 L36 29 H31 L39 38 H9 L17 29 H12 L19 19 H15 Z"/><path d="M21 38 V44 H27 V38"/><circle fill="currentColor" stroke="none" cx="24" cy="6" r="2.4"/><circle fill="currentColor" stroke="none" cx="22" cy="24" r="1.6"/><circle fill="currentColor" stroke="none" cx="28" cy="31" r="1.6"/><circle fill="currentColor" stroke="none" cx="18" cy="34" r="1.6"/>' },
    ],
  },
  {
    name: '뜨개',
    icons: [
      { id: 'yarn', name: '실타래', svg: '<circle cx="22" cy="22" r="15"/><path stroke-width="1.6" d="M10 14 C 18 14, 30 22, 33 32 M8 21 C 16 21, 24 28, 26 36 M16 9 C 26 11, 34 18, 36.5 25 M27 8 C 20 12, 11 22, 11 31"/><path d="M31 34 C 34 40, 40 43, 43 39"/>' },
      { id: 'hook', name: '코바늘', svg: '<path d="M10 42 L34 12 C 37 8, 42 11, 39.5 15 C 38 17, 35.5 16, 35.5 14"/><path d="M8 40 L20 25 L24 28.5 L12.5 43 C 10 45, 6 43, 8 40 Z" fill="var(--paper, #fff)"/><path stroke-width="1.6" d="M39 16 C 44 24, 38 30, 32 28 C 26 26, 30 38, 40 38"/>' },
    ],
  },
];

const ICONS = new Map(ICON_GROUPS.flatMap((g) => g.icons).map((i) => [i.id, i]));
export const iconArt = (id: string) => ICONS.get(id);

/** 칸 차례대로 처음 그림 (고르기 전 · 예전에 저장한 설정) */
export const DEFAULT_ICONS = ['bag', 'blanket', 'hat', 'doll', 'keyring', 'home'];

/**
 * 직접 올린 그림 — 화면에서 작은 PNG(모양만, 한 변 ICON_SIDE)로 줄여 설정에 그대로 담는다.
 * 파일을 따로 두지 않아 지우고 치울 것이 없다. 색은 버리고 모양(투명도)만 mask 로 쓴다.
 */
export const ICON_SIDE = 144;
export const ICON_DATA_MAX = 60_000;
const ICON_DATA = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/;
export const isOwnIcon = (v: string) => v.length <= ICON_DATA_MAX && ICON_DATA.test(v);
export const isShopIcon = (v: unknown): v is string => typeof v === 'string' && (ICONS.has(v) || isOwnIcon(v));
