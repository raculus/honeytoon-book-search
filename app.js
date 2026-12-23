require("./logger").initLogger();

const bodyParser = require("body-parser");
const express = require("express");
const SheetParser = require("./sheet-parser");
const app = express();
const port = 3001;

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (res.statusCode >= 400) {
      const duration = Date.now() - start;
      const message = `HTTP ${res.statusCode} ${req.method} ${req.originalUrl} (${duration}ms)`;
      if (res.statusCode >= 500) {
        console.error(message);
      } else {
        console.warn(message);
      }
    }
  });
  next();
});

app.use(express.static("views"));
app.use(bodyParser.urlencoded({ extended: true }));
app.set("view engine", "ejs");
app.locals.assetVersion = process.env.ASSET_VERSION || Date.now().toString();

let sheet = new SheetParser();
sheet
  .ready()
  .then(() => {
    console.log(
      `Sheet loaded: ${sheet.getBookList().length} books (${sheet.getBookcaseNumList().length} bookcases, ${sheet.getGenreList().length} genres)`
    );
  })
  .catch((err) => {
    console.error("Failed to load initial sheet:", err);
  });

app.get("/check-updates", async (req, res) => {
  const sheet2 = new SheetParser();
  await sheet2.ready();

  // 변경 여부 확인
  const isUpdated = JSON.stringify(sheet2.getBookList()) !== JSON.stringify(sheet.getBookList());

  if (isUpdated) {
    sheet = sheet2; // 변경 사항 적용
    console.log(
      `Sheet Updated: ${sheet.getBookList().length} books (${sheet.getBookcaseNumList().length} bookcases, ${sheet.getGenreList().length} genres)`
    );
  }

  res.json({ isUpdated }); // 변경 여부만 응답
});


app.get("/", async (req, res) => {
  res.set("Cache-Control", "no-cache");
  const bookList = sheet.getBookList();
  const bookcaseNums = sheet.getBookcaseNumList();
  const genreList = sheet.getGenreList();

  res.render("index", {
    bookList: bookList,
    bookcaseNums: bookcaseNums,
    genreList: genreList,
  });
});

app.get("/map", (req, res) => {
  res.set("Cache-Control", "no-cache");
  // const num = req.query.num;
  res.render("map", {
    num: req.query.num,
  });
});
// function managePage(req, res) {
//   const bookList = xlsxParser.getBookList();
//   const genre = xlsxParser.getGenre();
//   const bookcaseNums = xlsxParser.getBookcaseNums(bookList);
//   const sheetNames = xlsxParser.getSheetNames();
//   const manage = xlsxParser.getManage();

//   res.render("manage", {
//     sheetNames: sheetNames,
//     bookList: bookList,
//     bookcaseNums: bookcaseNums,
//     genre: genre,
//     manage: manage,
//   });
// }
// app.get("/manage", function (req, res) {
//   res.render("check-password", { isFail: false });
// });

// app.post("/manage", function (req, res) {
//   const manage = xlsxParser.getManage()[0];
//   const input = req.body.password;
//   if (input !== manage.PW) {
//     res.render("check-password", { isFail: true });
//   } else {
//     managePage(req, res);
//   }
// });


app.listen(port, () => {
  console.log(`Starting server : http://localhost:${port}`);
});
