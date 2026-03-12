var express = require('express');
var router = express.Router();
let userModel = require('../schemas/users')

function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

router.get('/', async function (req, res) {
    let data = await userModel.find({
        isDeleted: false
    }).populate({
        path: 'role',
        select: 'name'
    });
    res.send(data);
});

router.get('/_ping', function (req, res) {
    res.send({ ok: true })
})

router.get('/:id', async function (req, res) {
    try {
        let id = req.params.id;
        let result = await userModel.findOne({
            isDeleted: false,
            _id: id
        }).populate({
            path: 'role',
            select: 'name'
        });
        if (result) {
            res.send(result)
        } else {
            res.status(404).send({
                message: "ID NOT FOUND"
            })
        }
    } catch (error) {
        res.status(404).send({
            message: error.message
        })
    }
});

router.post('/', async function (req, res) {
    let newUser = new userModel({
        username: req.body.username,
        password: req.body.password,
        email: req.body.email,
        fullName: req.body.fullName,
        avatarUrl: req.body.avatarUrl,
        status: req.body.status,
        role: req.body.role,
        loginCount: req.body.loginCount
    })
    await newUser.save()
    res.send(newUser)
})

// Enable user by email + username
router.post('/enable', async function (req, res) {
    try {
        let email = (req.body.email || '').trim()
        let username = (req.body.username || '').trim()

        if (!email || !username) {
            return res.status(400).send({
                message: "email and username are required"
            })
        }

        let result = await userModel.findOneAndUpdate(
            {
                isDeleted: false,
                email: new RegExp('^' + escapeRegex(email) + '$', 'i'),
                username: new RegExp('^' + escapeRegex(username) + '$', 'i')
            },
            { $set: { status: true } },
            { new: true }
        ).populate({
            path: 'role',
            select: 'name'
        });

        if (result) {
            res.send(result)
        } else {
            res.status(404).send({
                message: "USER NOT FOUND"
            })
        }
    } catch (error) {
        res.status(400).send({
            message: error.message
        })
    }
})

// Disable user by email + username
router.post('/disable', async function (req, res) {
    try {
        let email = (req.body.email || '').trim()
        let username = (req.body.username || '').trim()

        if (!email || !username) {
            return res.status(400).send({
                message: "email and username are required"
            })
        }

        let result = await userModel.findOneAndUpdate(
            {
                isDeleted: false,
                email: new RegExp('^' + escapeRegex(email) + '$', 'i'),
                username: new RegExp('^' + escapeRegex(username) + '$', 'i')
            },
            { $set: { status: false } },
            { new: true }
        ).populate({
            path: 'role',
            select: 'name'
        });

        if (result) {
            res.send(result)
        } else {
            res.status(404).send({
                message: "USER NOT FOUND"
            })
        }
    } catch (error) {
        res.status(400).send({
            message: error.message
        })
    }
})

router.put('/:id', async function (req, res) {
    try {
        let id = req.params.id;
        let result = await userModel.findOneAndUpdate(
            { _id: id, isDeleted: false },
            req.body,
            { new: true }
        ).populate({
            path: 'role',
            select: 'name'
        });

        if (result) {
            res.send(result)
        } else {
            res.status(404).send({
                message: "ID NOT FOUND"
            })
        }
    } catch (error) {
        res.status(404).send({
            message: error.message
        })
    }
})

router.delete('/:id', async function (req, res) {
    try {
        let id = req.params.id;
        let result = await userModel.findOne({
            isDeleted: false,
            _id: id
        });
        if (result) {
            result.isDeleted = true
            await result.save();
            res.send(result)
        } else {
            res.status(404).send({
                message: "ID NOT FOUND"
            })
        }
    } catch (error) {
        res.status(404).send({
            message: error.message
        })
    }
})

module.exports = router;
