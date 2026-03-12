var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
let mongoose = require('mongoose')
let seedIfEmpty = require('./utils/seedIfEmpty')

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');

var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/api/v1/products', require('./routes/products'))
app.use('/api/v1/categories', require('./routes/categories'))
app.use('/api/v1/roles', require('./routes/roles'))
app.use('/api/v1/users', require('./routes/apiUsers'))

mongoose.connect('mongodb://localhost:27017/ktr');
mongoose.connection.on('connected', function () {
  console.log("connected");
  seedIfEmpty().catch(function (err) {
    console.error("seed error:", err && err.message ? err.message : err);
  })
})
mongoose.connection.on('disconnecting', function () {
  console.log("disconnected");
})

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
    return res.status(404).send({
      message: "NOT FOUND",
      path: req.originalUrl,
      method: req.method
    })
  }
  next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  res.status(err.status || 500);

  if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
    return res.send({
      message: err.message,
      status: err.status || 500,
      path: req.originalUrl,
      method: req.method
    })
  }

  // render the error page (fallback to plain text if views missing)
  try {
    res.render('error');
  } catch (e) {
    res.type('text').send(err.message)
  }
});

module.exports = app;
