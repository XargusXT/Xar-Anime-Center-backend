const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const authController = {
    login: async (req, res) => {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                return res.status(200).json({ 
                    success:false,
                    message: 'Usuario y contraseña son obligatorios' 
                });
            }

            // CASO 2: Usuarios de BD
            const result = await pool.query(
                'SELECT * FROM usuarios WHERE nombre = $1',
                [username]
            );

            if (result.rows.length === 0) {
                return res.status(200).json({ 
                    success:false,
                    message: 'Usuario o contraseña incorrectos' 
                });
            }

            const user = result.rows[0];
            const validPassword = await bcrypt.compare(password, user.password);

            if (!validPassword) {
                return res.status(200).json({ 
                    success:false,
                    message: 'Usuario o contraseña incorrectos' 
                });
            }           
            console.log(user.id_usuario) 
            res.status(201).json({
                success:true,
                user:user.id_usuario
            });

        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ 
                error: 'Error en el servidor' 
            });
        }
    },
    create: async (req, res) => {
        try {
            const { username, password } = req.body;

            if (!username || !password) {
                console.log('campos vacios')
                return res.status(200).json({ 
                    success:false,
                    message: 'Usuario y contraseña son obligatorios' 
                });
            }

            const resultado_busqueda = await pool.query(
                'SELECT * FROM PUBLIC.usuarios WHERE nombre= $1',[username]
            );
            if(resultado_busqueda.rows.length !=0){
                console.log('Error ,nombre ya usado')
                return res.status(200).json({
                    success:false,
                    message:'Usuario ya existente'
                })
            }
            nueva_password=await bcrypt.hash(password,10);

            // CASO 2: Usuarios de BD
            const result = await pool.query(
                'INSERT INTO public.usuarios(nombre,password) VALUES ($1, $2) RETURNING id_usuario ',[username,nueva_password]
            );

            if(result.rows.length!=0){
                return res.status(200).json({
                success:true,
                message:'Esta pinchando',
                user:result.rows.id_usuario
            })
            }
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ 
                error: 'Error en el servidor' 
            });
        }
    },
    getUser: async (req, res) => {
        try {
            const { id } = req.body;

            if (id==0) {
                console.log('entro desde la url directamente')
                return res.status(200).json({ 
                    success:false,
                    message: 'Usuario no autenticado' 
                });
            }

            const result = await pool.query(
                'SELECT * FROM PUBLIC.usuarios WHERE id_usuario= $1',[id]
            );
            if(result.rows.length==0){
                
                return res.status(200).json({
                    success:false,
                    message:'El usuario no existe'
                })
            }else{
                console.log(result.rows)
                return res.status(200).json({
                    success:true,
                    user:result.rows[0]
                })
            }
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ 
                error: 'Error en el servidor' 
            });
        }
    },
    setting: async (req, res) => {
        try {
            const { id } = req.body;

            if (id==0) {
                console.log('entro desde la url directamente')
                return res.status(200).json({ 
                    success:false,
                    message: 'Usuario no autenticado' 
                });
            }

            const result = await pool.query(
                'SELECT * FROM PUBLIC.usuarios WHERE id_usuario= $1',[id]
            );

            const busqueda = await pool.query(
                'SELECT * FROM PUBLIC.comentarios WHERE id_usuario= $1',[id]
            );

            if(result.rows.length!=0){
                console.log(result.rows)
                return res.status(200).json({
                    success:true,
                    user:{
                        id_usuario:result.rows[0].id_usuario,
                        nombre:result.rows[0].nombre,
                        clave:result.rows[0].password,
                        cantidad_de_comentarios:busqueda.rows.length
                    }
                })
            }else{
                return res.status(200).json({
                    success:false,
                    message:'El usuario no existe'
                })
            }
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ 
                error: 'Error en el servidor' 
            });
        }
    },
};

module.exports = authController;