require('dotenv').config();
const express = require('express');
const cors = require('cors');
// 姚兴金
const path = require('path');
const usersRouter = require('./routes/users');
const authRouter = require('./routes/auth');
const userRouter = require('./routes/user');
const { router: captchaRouter } = require('./routes/captcha');
const { router: emailCodeRouter } = require('./routes/emailCode');
const deviceRouter = require('./routes/device');
// 张凯淇
const catemanage = require('./routes/CateManage');
const recybin = require('./routes/RecyBin');
const analysis = require('./routes/Analysis');
const todos = require('./routes/todos');
const notes = require('./routes/notes');

const app = express();

app.use(cors());
app.use(express.json());

// 静态文件服务 - 上传的头像
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/users', usersRouter);
app.use('/api/auth', authRouter);
app.use('/api/user', userRouter);
app.use('/api/auth', captchaRouter);
app.use('/api/auth', emailCodeRouter);
app.use('/api/device', deviceRouter);
// 张凯淇
app.use('/api/catemanage', catemanage);
app.use('/api/recybin', recybin);
app.use('/api', analysis);
app.use('/api/todo', todos);
app.use('/api/notes', notes);


app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
