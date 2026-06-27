const mongo0se = require('mongoose')

const menuItemSchema = new 
mongoose.Scheme({
    name: String,
    price: Number,
    description: String,
    image: String
});

module.exports = 
mongoose.model('MenuItem',
menuItemSchema);