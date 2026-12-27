// Code is written in English: names, comments and file names. Only words people read on screen are Vietnamese.
// Usage: pnpm check:english (website) or npm run check:english (backend)
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'acorn';
import { full } from 'acorn-walk';

const FOLDERS = ['src', 'worker', 'test', 'tests', 'scripts'];
const ALLOWED_FILES = ['previous-website.js']; // translates the old names, on purpose
const VIETNAMESE_LETTERS = /[À-ỹĐđ]/;
// Common Vietnamese words typed without accents. Words that are also English (can, ban, so, them, hang...) are left out.
const VIETNAMESE_WORDS = new Set(
  `khach ngay nguoi nhan vien tien sdt diachi phong giuong huong luu xoa sua danh sach thai ghi lich coc thue mua giao duyet chot hoahong
  nhom tuoi thang tuan hinh tich loai buoc viec moi chua khong dang kiem ten gia nha truoc sau dau cuoi trong ngoai kenh dongy theo thay
  doi goi gui nhac nghi hoc chu vay ky xem hen canho canha matkhau dangnhap taikhoan soluong tongtien trangthai ghichu ngaysinh`.split(
    /\s+/,
  ),
);

const problems = [];
const listFiles = (folder) => {
  try {
    return readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.m?js$/.test(entry.name))
      .map((entry) => join(entry.parentPath, entry.name));
  } catch {
    return [];
  }
};
const wordsOf = (name) => name.split(/[_$\d]+|(?<=[a-z])(?=[A-Z])/).map((word) => word.toLowerCase());
const vietnameseWord = (name) => (VIETNAMESE_LETTERS.test(name) ? name : wordsOf(name).find((word) => VIETNAMESE_WORDS.has(word)));

for (const file of FOLDERS.flatMap(listFiles)) {
  const shortName = file.split(/[\\/]/).at(-1);
  if (ALLOWED_FILES.includes(shortName)) continue;
  if (vietnameseWord(shortName.replace(/\.m?js$/, '').replaceAll('-', '_'))) problems.push(`${file}: file name is not English`);
  const seen = new Set();
  const check = (name, line) => {
    const word = !seen.has(name) && vietnameseWord(name);
    seen.add(name);
    if (word) problems.push(`${file}:${line}  "${name}": "${word}" is Vietnamese. Use a clear English name.`);
  };
  const tree = parse(readFileSync(file, 'utf8'), {
    ecmaVersion: 'latest',
    sourceType: 'module',
    locations: true,
    onComment: (block, text, start, end, from) => {
      if (VIETNAMESE_LETTERS.test(text.replace(/"[^"]*"|“[^”]*”/g, '')))
        problems.push(`${file}:${from.line}  comment is not English: ${text.trim().slice(0, 60)}`);
    },
  });
  full(tree, (node) => {
    if (node.type === 'Identifier') check(node.name, node.loc.start.line);
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier') check(node.id.name, node.loc.start.line);
    if (node.type === 'MemberExpression' && !node.computed) check(node.property.name, node.loc.start.line);
    // A key with accents is a word saved in the book, such as { "Gọi": icon }.
    if (node.type === 'Property' && !node.computed && node.key.type === 'Identifier' && !VIETNAMESE_LETTERS.test(node.key.name))
      check(node.key.name, node.loc.start.line);
    if (/Function/.test(node.type))
      for (const name of [node.id, ...node.params]) if (name?.type === 'Identifier') check(name.name, node.loc.start.line);
  });
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} name(s) or comment(s) are not in English. Words shown to people stay Vietnamese, code does not.`);
  process.exit(1);
}
console.log('All names and comments are in English.');
