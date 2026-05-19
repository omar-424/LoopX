const express = require('express'); //express is a web framework for Node.js
const app = express(); // create app from express object
const PORT= 8080; //Server Listening Port
usersRouter = require('./api/users/users.services');
app.use('/api/users',usersRouter);
/// Connect to Database
app.use(express.json());
app.get('/',(req,res)=>{
console.log (`Incoming Request http://localhost:${PORT}`)
res.status(200).send("<H1>Welcome TO Node.js Server</H1>")
});
app.listen(PORT,
()=> console.log (`your server is up and run on http://localhost:${PORT}`)
);